import type { DailyPuzzle, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import { lockUser } from '@/lib/progress/service';
import { siteUrl } from '@/lib/site-url';
import { bugHuntCard } from '@/lib/play/cards-code';
import { BUG_HUNT_ITEMS } from '@/lib/play/items';
import { puzzleNumber } from '@/lib/play/oneshot';
import { playDay, seeded } from '@/lib/play/rules';

/** The Daily Bug: one bug hunt card a day, the same for everyone, one try, line pick only. */

type Tx = Prisma.TransactionClient;

export const DAILY_BUG_XP = 5;
export const DAILY_BUG_COMMUNITY = 'daily-bug';

// shortcut: the rotation depends on the pool's size and key order, so adding or removing a bug
// reshuffles the days not yet played (played days keep their stored ref), fine until the pool settles.
const POOL = BUG_HUNT_ITEMS.map((i) => i.key).sort();

/** The bug of a puzzle number: every bug once, in a fresh order each round, then again. */
export function bugRefFor(number: number, pool: readonly string[] = POOL): string {
  const round = Math.floor((number - 1) / pool.length);
  return shuffle([...pool], seeded(round))[(number - 1) % pool.length];
}

export interface DailyBugDTO {
  number: number;
  state: 'open' | 'done';
  promptId: string;
  solved: boolean;
  xp: number;
  /** Only once done, and never the line or the code. */
  share: string | null;
  /** Only once done, and only when the day's post exists. */
  discussion: { href: string } | null;
}

/** Today's puzzle, created on the first request. Two requests at once still make one row. */
async function todaysPuzzle(day: Date): Promise<DailyPuzzle> {
  const where = { kind_day: { kind: 'BUG_HUNT' as const, day } };
  const found = await prisma.dailyPuzzle.findUnique({ where });
  if (found) return found;
  const number = puzzleNumber(day);
  await prisma.dailyPuzzle.createMany({
    data: [{ kind: 'BUG_HUNT', day, number, ref: bugRefFor(number) }],
    skipDuplicates: true,
  });
  return prisma.dailyPuzzle.findUniqueOrThrow({ where });
}

/**
 * The day's discussion post, once. The id is derived from the puzzle, so the primary key
 * decides a race. It is written by the first admin, never by a value a client sent.
 * Returns its id, or null while the community, an admin or the post is missing.
 */
async function ensurePost(db: Tx | typeof prisma, puzzle: DailyPuzzle): Promise<string | null> {
  const id = `daily-bug-${puzzle.id}`;
  const post = await db.post.findUnique({ where: { id }, select: { removedAt: true } });
  if (post) return post.removedAt ? null : id;
  const [community, admin] = await Promise.all([
    db.community.findUnique({ where: { slug: DAILY_BUG_COMMUNITY }, select: { id: true } }),
    db.user.findFirst({
      where: { role: 'ADMIN', status: 'ACTIVE' },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    }),
  ]);
  if (!community || !admin) return null;
  await db.post.createMany({
    data: [
      {
        id,
        communityId: community.id,
        authorId: admin.id,
        title: `Daily bug #${puzzle.number}`,
        body: 'Talk about today’s bug: how you hunted for it and what you would change. If you post the answer, say so on the first line so others can skip it.',
      },
    ],
    skipDuplicates: true,
  });
  return id;
}

/** The puzzle a stored daily prompt belongs to. Refused once the play day has changed. */
export async function dailyBugPuzzle(tx: Tx, puzzleId: string, now: Date): Promise<DailyPuzzle> {
  const puzzle = await tx.dailyPuzzle.findUnique({ where: { id: puzzleId } });
  if (!puzzle) throw notFound('Puzzle not found');
  if (puzzle.day.getTime() !== playDay(now).getTime()) throw conflict('A new bug has started.');
  return puzzle;
}

/** Called in the answer's own transaction: the one try is over, whatever the pick. */
export async function finishDailyBug(
  tx: Tx,
  puzzle: DailyPuzzle,
  userId: string,
  solved: boolean,
  paid: number,
  now: Date
): Promise<void> {
  const data = { tries: 1, solved, finishedAt: now, xpAwarded: paid };
  await tx.dailyPuzzleAttempt.upsert({
    where: { puzzleId_userId: { puzzleId: puzzle.id, userId } },
    create: { puzzleId: puzzle.id, userId, variant: 0, guesses: [], ...data },
    update: data,
  });
  await ensurePost(tx, puzzle);
}

/** Today's bug for this learner: makes the puzzle, the learner's one prompt and the attempt on first read. */
export async function readDailyBug(userId: string): Promise<DailyBugDTO> {
  const puzzle = await todaysPuzzle(playDay(new Date()));
  const { prompt, attempt } = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId); // two quick reads cannot both make a card
    const where = { userId, kind: 'BUG_HUNT' as const, day: puzzle.day, answer: { path: ['daily'], equals: puzzle.id } };
    let prompt = await tx.playPrompt.findFirst({ where, select: { id: true } });
    if (!prompt) {
      const [card] = await bugHuntCard.build([{ ref: puzzle.ref, variant: 0 }]);
      prompt = await tx.playPrompt.create({
        data: {
          userId,
          kind: 'BUG_HUNT',
          ref: puzzle.ref,
          variant: 0,
          day: puzzle.day,
          payload: card.payload,
          answer: { ...(card.answer as object), daily: puzzle.id },
          windowMs: card.windowMs,
        },
        select: { id: true },
      });
    }
    const attempt = await tx.dailyPuzzleAttempt.upsert({
      where: { puzzleId_userId: { puzzleId: puzzle.id, userId } },
      create: { puzzleId: puzzle.id, userId, variant: 0, guesses: [] },
      update: {},
    });
    return { prompt, attempt };
  });
  const done = !!attempt.finishedAt;
  const postId = done ? await ensurePost(prisma, puzzle) : null;
  return {
    number: puzzle.number,
    state: done ? 'done' : 'open',
    promptId: prompt.id,
    solved: attempt.solved,
    xp: attempt.xpAwarded,
    share: done ? `North bug #${puzzle.number}: ${attempt.solved ? 'found it' : 'missed it'}\n${siteUrl()}` : null,
    discussion: postId ? { href: `/huddle/post/${postId}` } : null,
  };
}
