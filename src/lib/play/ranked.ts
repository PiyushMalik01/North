import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import { lockUser } from '@/lib/progress/service';
import { friendIds, person, personSelect, type FriendPerson } from '@/lib/friends/service';
import { periodBounds } from '@/lib/quests/rules';
import { choiceWhere, quizCard } from '@/lib/play/choice';
import { readableTreesOf } from '@/lib/skills/access';
import { dayKey, playDay, seeded } from '@/lib/play/rules';
import {
  RANKED,
  calledItHeld,
  isCalled,
  levelOf,
  openingRating,
  ratingAfter,
  scoreOf,
  seasonStart,
  seedOf,
  tierOf,
} from '@/lib/play/ranked-rules';

type Tx = Prisma.TransactionClient;
type Entry = Prisma.RankedEntryGetPayload<object>;

/** Finished sets read back for the title. */
const TITLE_LOOKBACK = 52;

/** GET and POST /api/play/ranked. Score, calledIt and ratingChange are null until done. */
export interface RankedState {
  week: string;
  state: 'open' | 'in_progress' | 'done';
  predicted: number | null;
  answered: number;
  /** Only while in progress, so the questions are never listed before the prediction. */
  promptIds: string[];
  score: number | null;
  calledIt: boolean | null;
  tier: string;
  rating: number;
  ratingChange: number | null;
  /** "Called it" is held. */
  title: boolean;
  /** Ten eligible practice questions exist now. Always true once a set has started. */
  canStart: boolean;
  friends: (FriendPerson & { tier: string })[];
}

/** The IST Monday of the week of `now`, as a `@db.Date` value. */
const weekOf = (now: Date): Date => playDay(periodBounds('weekly', now).start!);

/**
 * Score and rating of a set from its stored prompts, an unanswered one counting
 * wrong. Written once: a second finish finds `finishedAt` set and changes nothing.
 */
async function finalise(tx: Tx, entry: Entry, now: Date): Promise<void> {
  const prompts = await tx.playPrompt.findMany({
    where: { id: { in: entry.promptIds }, userId: entry.userId },
    select: { answer: true, correct: true },
  });
  const right = prompts.filter((p) => p.correct === true).length;
  await tx.rankedEntry.updateMany({
    where: { id: entry.id, finishedAt: null },
    data: {
      score: scoreOf(right),
      ratingAfter: ratingAfter(
        entry.ratingBefore,
        prompts.map((p) => levelOf(p.answer)), // stored at the draw, so a later edit cannot move it
        prompts.map((p) => p.correct === true)
      ),
      finishedAt: now,
    },
  });
}

/** Sets of earlier weeks left unfinished are closed, once, under the learner lock. */
async function finaliseStale(userId: string, now: Date): Promise<void> {
  const where = { userId, finishedAt: null, week: { lt: weekOf(now) } };
  if ((await prisma.rankedEntry.count({ where })) === 0) return;
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    for (const e of await tx.rankedEntry.findMany({ where })) await finalise(tx, e, now);
  });
}

/**
 * Called by `answerPrompt` right after a ranked answer is saved, in its transaction:
 * closes the set when the tenth is answered. A set already finished, or from an
 * earlier week, takes no more answers (409, which rolls the answer back).
 */
export async function afterRankedAnswer(tx: Tx, userId: string, entryId: string, now: Date) {
  const entry = await tx.rankedEntry.findFirst({ where: { id: entryId, userId } });
  if (!entry || entry.finishedAt || entry.week < weekOf(now)) throw conflict('This set is over.');
  const answered = await tx.playPrompt.count({
    where: { id: { in: entry.promptIds }, userId, answeredAt: { not: null } },
  });
  if (answered === RANKED.setSize) await finalise(tx, entry, now);
}

/** The last set's rating, as the next one opens from it. */
const lastRating = (e: { ratingAfter: number | null; ratingBefore: number; startedAt: Date }) => ({
  rating: e.ratingAfter ?? e.ratingBefore,
  startedAt: e.startedAt,
});

const STARTED: ('IN_PROGRESS' | 'COMPLETED' | 'REINFORCED')[] = ['IN_PROGRESS', 'COMPLETED', 'REINFORCED'];

/** Practice questions a learner's own started skills make eligible for a set, on skill trees they may read. */
const eligible = async (
  db: Prisma.TransactionClient | typeof prisma,
  userId: string,
  skillIds: string[]
): Promise<Prisma.QuestionWhereInput> => ({
  ...choiceWhere,
  practice: true,
  skillId: { in: skillIds },
  skill: { retiredAt: null, tree: await readableTreesOf(userId, 'SKILL', db) },
});

async function countEligible(userId: string): Promise<number> {
  const skills = await prisma.userSkillProgress.findMany({
    where: { userId, status: { in: STARTED } },
    select: { skillId: true },
  });
  return prisma.question.count({
    where: await eligible(
      prisma,
      userId,
      skills.map((s) => s.skillId)
    ),
  });
}

/**
 * Start this week's set with the prediction. One per learner per IST week: asking
 * again returns the same set and ignores the new prediction.
 */
export async function startRanked(userId: string, predicted: number): Promise<RankedState> {
  const now = new Date();
  await finaliseStale(userId, now);
  const week = weekOf(now);
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    if (await tx.rankedEntry.findUnique({ where: { userId_week: { userId, week } }, select: { id: true } }))
      return;
    const skills = await tx.userSkillProgress.findMany({
      where: { userId, status: { in: STARTED } },
      select: { skillId: true },
    });
    // Practice questions only: the skill tests' bank stays unseen. shortcut: loads every eligible id, sample in SQL past thousands.
    const pool = await tx.question.findMany({
      where: await eligible(
        tx,
        userId,
        skills.map((s) => s.skillId)
      ),
      select: { id: true, skillId: true, skill: { select: { difficulty: true } } },
      orderBy: { id: 'asc' },
    });
    if (pool.length < RANKED.setSize) {
      throw conflict('Ranked sets need ten practice questions. Start a few more skills first.');
    }
    const random = seeded(seedOf(`${dayKey(week)}:${userId}`));
    const picks = shuffle(pool, random).slice(0, RANKED.setSize);
    const last = await tx.rankedEntry.findFirst({
      where: { userId },
      orderBy: { week: 'desc' },
      select: { ratingAfter: true, ratingBefore: true, startedAt: true },
    });
    const entry = await tx.rankedEntry.create({
      data: {
        userId,
        week,
        predicted,
        promptIds: [],
        ratingBefore: openingRating(last ? lastRating(last) : null, now),
      },
    });
    const variants = picks.map(() => Math.floor(random() * 2 ** 31));
    const built = await quizCard.build(picks.map((q, i) => ({ ref: q.id, variant: variants[i] })));
    const promptIds: string[] = [];
    for (const [i, q] of picks.entries()) {
      const { id } = await tx.playPrompt.create({
        data: {
          userId,
          kind: 'QUIZ',
          ref: q.id,
          variant: variants[i],
          skillId: q.skillId,
          day: playDay(now),
          payload: built[i].payload,
          answer: {
            ...(built[i].answer as object),
            ranked: entry.id,
            level: RANKED.difficulty[picks[i].skill.difficulty],
          },
          windowMs: null, // speed never changes a score
        },
        select: { id: true },
      });
      promptIds.push(id);
    }
    await tx.rankedEntry.update({ where: { id: entry.id }, data: { promptIds } });
  });
  return readRanked(userId, now);
}

/** This week's set and the tiers of friends who finished one this season. Fixed number of queries. */
export async function readRanked(userId: string, now = new Date()): Promise<RankedState> {
  await finaliseStale(userId, now);
  const week = weekOf(now);
  const [entry, finished, ids] = await Promise.all([
    prisma.rankedEntry.findUnique({ where: { userId_week: { userId, week } } }),
    prisma.rankedEntry.findMany({
      where: { userId, finishedAt: { not: null } },
      orderBy: { week: 'desc' },
      // shortcut: looks at the last 52 sets, so the title lapses after a year of only under-predictions; read by SQL if that matters
      take: TITLE_LOOKBACK,
    }),
    friendIds(userId),
  ]);
  const [answered, friendRows] = await Promise.all([
    entry && !entry.finishedAt
      ? prisma.playPrompt.count({
          where: { id: { in: entry.promptIds }, userId, answeredAt: { not: null } },
        })
      : 0,
    prisma.rankedEntry.findMany({
      where: { userId: { in: ids }, finishedAt: { gte: seasonStart(now) } },
      orderBy: [{ userId: 'asc' }, { finishedAt: 'desc' }],
      distinct: ['userId'],
      select: { ratingAfter: true, user: { select: personSelect } },
    }),
  ]);
  // Only before a set exists: the same pool the start draws from.
  const canStart = entry ? true : (await countEligible(userId)) >= RANKED.setSize;
  const done = entry?.finishedAt && entry.score !== null && entry.ratingAfter !== null ? entry : null;
  const latest = finished[0];
  const rating = done
    ? done.ratingAfter!
    : entry
      ? entry.ratingBefore
      : openingRating(latest ? lastRating(latest) : null, now);
  return {
    week: dayKey(week),
    state: done ? 'done' : entry ? 'in_progress' : 'open',
    predicted: entry?.predicted ?? null,
    answered,
    promptIds: entry && !done ? entry.promptIds : [],
    score: done?.score ?? null,
    calledIt: done ? isCalled(done.score!, done.predicted) : null,
    tier: tierOf(rating),
    rating,
    ratingChange: done ? done.ratingAfter! - done.ratingBefore : null,
    title: calledItHeld(finished.map((e) => ({ score: e.score!, predicted: e.predicted }))),
    canStart,
    friends: friendRows.map((r) => ({ ...person(r.user), tier: tierOf(r.ratingAfter ?? 0) })),
  };
}
