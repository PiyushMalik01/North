import { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { displayStreak } from '@/lib/progress/shared';
import { periodBounds } from '@/lib/quests/rules';
import { AWARD_POINTS } from '@/lib/huddle/points';
import { MAX_FRIENDS, friendIds, person, type FriendPerson } from '@/lib/friends/service';

export const BOARD_TOP = 25;
export const SCOPES = ['friends', 'college', 'all'] as const;
export const METRICS = ['mastery', 'consistency', 'contribution'] as const;
export const RANGES = ['week', 'all'] as const;

export type BoardScope = (typeof SCOPES)[number];
export type BoardMetric = (typeof METRICS)[number];
export type BoardRange = (typeof RANGES)[number];

export interface BoardRow extends FriendPerson {
  value: number;
  rank: number;
  you: boolean;
  streak: number;
}

export interface BoardResponse {
  scope: BoardScope;
  metric: BoardMetric;
  range: BoardRange;
  rows: BoardRow[];
  /** The viewer's own row when they are in the scope but outside `rows`. */
  me: BoardRow | null;
  /** False when the viewer has not opted in, so a screen can offer the switch. */
  optedIn: boolean;
  /** The viewer's verified college name, or else their profile label as typed. */
  college: string | null;
  /** True when the board is the viewer's verified college membership. */
  verified: boolean;
}

const IST = Prisma.sql`interval '5 hours 30 minutes'`;

/** One row per learner with a value, restricted to the pool. `userId` and `value` columns. */
function aggregate(metric: BoardMetric, range: BoardRange, now: Date): Prisma.Sql {
  const { start, end } = periodBounds('weekly', now);
  const inPool = Prisma.sql`IN (SELECT id FROM pool)`;
  if (metric === 'mastery' && range === 'all') {
    // Aura: the rule of auraOf in play/rules.ts, summed in SQL.
    return Prisma.sql`
      SELECT s."userId", SUM(
        CASE WHEN m."dimmedAt" IS NOT NULL THEN v.n / 2 ELSE v.n END
      )::int AS value
      FROM "UserSkillProgress" s
      JOIN "SkillNode" k ON k.id = s."skillId" AND k."retiredAt" IS NULL
      LEFT JOIN (
        SELECT r."userId", a."skillId", MAX(r.score) AS score
        FROM "AssessmentResult" r JOIN "Assessment" a ON a.id = r."assessmentId"
        WHERE r.passed AND r."userId" ${inPool}
        GROUP BY r."userId", a."skillId"
      ) b ON b."userId" = s."userId" AND b."skillId" = s."skillId"
      LEFT JOIN "NodeMemory" m ON m."userId" = s."userId" AND m."skillId" = s."skillId"
      CROSS JOIN LATERAL (
        SELECT (round((COALESCE(b.score, 0) / 10.0)::numeric) + 2 * COALESCE(m.box, 0))::int AS n
      ) v
      WHERE s."completedAt" IS NOT NULL AND s."userId" ${inPool}
      GROUP BY s."userId"`;
  }
  if (metric === 'mastery') {
    // Proof XP this week (scheduled echoes only: relight cards are answered off schedule), plus 10 per right echo answer and minus 10 per missed one, never below 0.
    return Prisma.sql`
      SELECT "userId", GREATEST(0, SUM(n))::int AS value FROM (
        SELECT "userId", "xpEarned" AS n FROM "ActivityLog"
          WHERE action = 'assessment.passed' AND "createdAt" >= ${start} AND "createdAt" < ${end}
            AND "userId" ${inPool}
        UNION ALL
        SELECT "userId", CASE WHEN correct THEN 10 ELSE -10 END FROM "PlayPrompt"
          WHERE kind = 'ECHO' AND correct IS NOT NULL AND (answer->>'relight') IS DISTINCT FROM 'true'
            AND "answeredAt" >= ${start} AND "answeredAt" < ${end} AND "userId" ${inPool}
      ) x GROUP BY "userId"`;
  }
  if (metric === 'consistency' && range === 'all') {
    return Prisma.sql`SELECT "userId", "longestStreak" AS value FROM "UserProfile" WHERE "userId" ${inPool}`;
  }
  if (metric === 'consistency') {
    return Prisma.sql`
      SELECT "userId", COUNT(DISTINCT (("createdAt" + ${IST})::date))::int AS value FROM "ActivityLog"
      WHERE "xpEarned" > 0 AND "createdAt" >= ${start} AND "createdAt" < ${end} AND "userId" ${inPool}
      GROUP BY "userId"`;
  }
  if (range === 'all') {
    return Prisma.sql`SELECT id AS "userId", GREATEST(0, "socialPoints") AS value FROM "User" WHERE id ${inPool}`;
  }
  // Awards, plus net votes from other people on the learner's own live posts and comments.
  return Prisma.sql`
    SELECT "userId", GREATEST(0, SUM(n))::int AS value FROM (
      SELECT "receiverId" AS "userId", ${AWARD_POINTS}::int AS n FROM "Award"
        WHERE "createdAt" >= ${start} AND "createdAt" < ${end} AND "receiverId" ${inPool}
      UNION ALL
      SELECT p."authorId", v.value FROM "PostVote" v JOIN "Post" p ON p.id = v."postId"
        WHERE p."removedAt" IS NULL AND p."authorId" <> v."userId" AND p."authorId" ${inPool}
          AND v."createdAt" >= ${start} AND v."createdAt" < ${end}
      UNION ALL
      SELECT c."authorId", v.value FROM "CommentVote" v JOIN "Comment" c ON c.id = v."commentId"
        JOIN "Post" cp ON cp.id = c."postId" AND cp."removedAt" IS NULL
        WHERE c."removedAt" IS NULL AND c."authorId" <> v."userId" AND c."authorId" ${inPool}
          AND v."createdAt" >= ${start} AND v."createdAt" < ${end}
    ) x GROUP BY "userId"`;
}

interface Ranked {
  id: string;
  value: number;
  rank: number;
  listed: boolean;
}

/**
 * A board for one viewer. Friends are the viewer plus accepted friends, and friendship is the
 * consent. College and all need the opt-in switch, and a block either way hides the pair.
 * Queries: viewer, friend ids (friends only), one ranking, one profile read.
 */
export async function readBoard(
  viewerId: string,
  { scope, metric, range }: { scope: BoardScope; metric: BoardMetric; range: BoardRange },
  now: Date = new Date()
): Promise<BoardResponse> {
  const viewer = await prisma.user.findUnique({
    where: { id: viewerId },
    select: {
      college: true,
      profile: { select: { leaderboardOptIn: true } },
      collegeMembership: { select: { status: true, collegeId: true, college: { select: { name: true } } } },
    },
  });
  const optedIn = viewer?.profile?.leaderboardOptIn ?? false;
  // A verified membership wins; otherwise the profile label, marked unverified.
  const member = viewer?.collegeMembership?.status === 'ACTIVE' ? viewer.collegeMembership : null;
  const label = member?.college.name ?? (viewer?.college?.trim() || null);
  const college = label?.toLowerCase() ?? null;
  const base = { scope, metric, range, optedIn, college: label, verified: member !== null };

  let pool: Prisma.Sql;
  if (scope === 'friends') {
    const ids = [viewerId, ...(await friendIds(viewerId)).slice(0, MAX_FRIENDS)];
    pool = Prisma.sql`SELECT id FROM "User" WHERE id IN (${Prisma.join(ids)})`;
  } else if (scope === 'college' && !college) {
    return { ...base, rows: [], me: null };
  } else {
    const sameCollege =
      scope !== 'college'
        ? Prisma.empty
        : member
          ? Prisma.sql`AND EXISTS (SELECT 1 FROM "CollegeMember" m
              WHERE m."userId" = u.id AND m."collegeId" = ${member.collegeId} AND m.status = 'ACTIVE')`
          : Prisma.sql`AND lower(regexp_replace(u.college, '^\\s+|\\s+$', '', 'g')) = ${college}`;
    pool = Prisma.sql`
      SELECT u.id FROM "User" u JOIN "UserProfile" p ON p."userId" = u.id
      WHERE u.status = 'ACTIVE' AND p."leaderboardOptIn" ${sameCollege}
        AND NOT EXISTS (
          SELECT 1 FROM "UserBlock" b
          WHERE (b."blockerId" = ${viewerId} AND b."blockedId" = u.id)
             OR (b."blockedId" = ${viewerId} AND b."blockerId" = u.id)
        )`;
  }

  const listed = scope === 'friends' ? Prisma.sql`TRUE` : Prisma.sql`(value > 0 AND rn <= ${BOARD_TOP})`;
  // shortcut: college and all rank the whole opted-in pool on each request, fine into the low
  // thousands of learners; move to a cached weekly table or materialized view beyond that.
  const ranked = await prisma.$queryRaw<Ranked[]>`
    WITH pool AS (${pool}),
    vals AS (
      SELECT pool.id, COALESCE(a.value, 0)::int AS value
      FROM pool LEFT JOIN (${aggregate(metric, range, now)}) a ON a."userId" = pool.id
    ),
    ranked AS (
      SELECT id, value,
        rank() OVER (ORDER BY value DESC)::int AS rank,
        row_number() OVER (ORDER BY value DESC, id)::int AS rn
      FROM vals
    )
    SELECT id, value, rank, ${listed} AS listed FROM ranked
    WHERE ${listed} OR id = ${viewerId}
    ORDER BY rn`;

  const users = await prisma.user.findMany({
    where: { id: { in: ranked.map((r) => r.id) } },
    select: {
      id: true,
      name: true,
      profile: { select: { avatar: true, dayStreak: true, streakFreezes: true, lastActiveDate: true } },
    },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  const toRow = (r: Ranked): BoardRow => {
    const u = byId.get(r.id)!;
    const p = u.profile;
    return {
      ...person(u),
      value: r.value,
      rank: r.rank,
      you: r.id === viewerId,
      streak: p
        ? displayStreak({ streak: p.dayStreak, freezes: p.streakFreezes, lastActive: p.lastActiveDate }, now)
        : 0,
    };
  };

  // A zero is not ranked on a shared board, so it gets no row there.
  const mine = ranked.find((r) => r.id === viewerId && !r.listed && (scope === 'friends' || r.value > 0));
  return {
    ...base,
    rows: ranked.filter((r) => r.listed).map(toRow),
    me: mine ? toRow(mine) : null,
  };
}
