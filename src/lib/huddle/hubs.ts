import { prisma } from '@/lib/prisma';
import { badRequest } from '@/lib/api/errors';
import { dayIndex } from '@/lib/progress/shared';
import { periodBounds } from '@/lib/quests/rules';
import { refused } from '@/lib/huddle/blocks';
import type { HubBoardDTO, HubMemberDTO } from '@/lib/huddle/types';

export const HUB_MAX_MEMBERS = 12;

/** The thread's owner, or throw: 400 for a direct chat, the neutral 403 for anyone else. */
export async function requireHubOwner(
  db: Pick<typeof prisma, 'thread'>,
  threadId: string,
  userId: string
): Promise<void> {
  const t = await db.thread.findUnique({
    where: { id: threadId },
    select: { type: true, ownerId: true },
  });
  if (t?.type !== 'GROUP') throw badRequest('Only group chats are hubs');
  if (t.ownerId !== userId) throw refused();
}

/** 400 unless the thread is a group chat. */
export async function requireGroup(threadId: string): Promise<void> {
  const t = await prisma.thread.findUnique({ where: { id: threadId }, select: { type: true } });
  if (t?.type !== 'GROUP') throw badRequest('Only group chats are hubs');
}

/**
 * The board for one hub. Six queries whatever the member count. A member who
 * does not share contributes no figures at all: their numbers are never read.
 *
 * The week and the sources are the quests' own: UTC week from Monday,
 * `lessons` = lesson and material ticks still standing since the start,
 * `testsPassed` = `assessment.passed` log rows. XP is the net `xpEarned` of the
 * week's log rows (an un-tick takes its XP back); the streak is the profile's,
 * as stored.
 */
export async function hubBoard(threadId: string, now = new Date()): Promise<HubBoardDTO> {
  const rows = await prisma.threadParticipant.findMany({
    where: { threadId },
    orderBy: [{ joinedAt: 'asc' }, { id: 'asc' }],
    select: {
      userId: true,
      sharesProgress: true,
      user: { select: { name: true } },
      thread: { select: { ownerId: true } },
    },
  });
  const sharing = rows.filter((r) => r.sharesProgress).map((r) => r.userId);
  const since = periodBounds('weekly', now).start as Date;
  const mine = { userId: { in: sharing } };
  const week = { ...mine, completedAt: { gte: since } };

  const [profiles, xp, passed, lessons, materials] = await Promise.all([
    prisma.userProfile.findMany({
      where: mine,
      select: { userId: true, dayStreak: true, lastActiveDate: true },
    }),
    prisma.activityLog.groupBy({
      by: ['userId'],
      where: { ...mine, createdAt: { gte: since } },
      _sum: { xpEarned: true },
    }),
    prisma.activityLog.groupBy({
      by: ['userId'],
      where: { ...mine, action: 'assessment.passed', createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.userContentProgress.groupBy({ by: ['userId'], where: week, _count: { _all: true } }),
    prisma.userMaterialProgress.groupBy({ by: ['userId'], where: week, _count: { _all: true } }),
  ]);

  const profile = new Map(profiles.map((p) => [p.userId, p]));
  const sum = (list: { userId: string; _count: { _all: number } }[], id: string) =>
    list.find((c) => c.userId === id)?._count._all ?? 0;
  const today = dayIndex(now);

  const members: HubMemberDTO[] = rows.map((r) => {
    const base = { id: r.userId, name: r.user.name ?? 'anon', isOwner: r.thread.ownerId === r.userId };
    if (!r.sharesProgress) return { ...base, shares: false };
    const p = profile.get(r.userId);
    const gap = p?.lastActiveDate ? today - dayIndex(p.lastActiveDate) : Infinity;
    return {
      ...base,
      shares: true,
      xp: Math.max(0, xp.find((x) => x.userId === r.userId)?._sum.xpEarned ?? 0),
      // The stored streak, as the dashboard shows it; display decay belongs in the shared streak code (Section 7).
      streak: p?.dayStreak ?? 0,
      lessons: sum(lessons, r.userId) + sum(materials, r.userId),
      testsPassed: sum(passed, r.userId),
      activeToday: gap === 0,
    };
  });

  const shared = members.filter((m) => m.shares);
  return {
    members,
    team: {
      xp: shared.reduce((n, m) => n + (m.shares ? m.xp : 0), 0),
      testsPassed: shared.reduce((n, m) => n + (m.shares ? m.testsPassed : 0), 0),
      sharing: shared.length,
      total: members.length,
    },
  };
}
