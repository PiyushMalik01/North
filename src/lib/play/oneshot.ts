import type { DailyPuzzle, DailyPuzzleAttempt } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import { lockUser } from '@/lib/progress/service';
import { PREDICT_ITEMS } from '@/lib/play/items';
import { dayKey, playDay, seeded } from '@/lib/play/rules';
import type { OneShotDTO, OneShotState } from '@/lib/play/types';
import { awardPractice } from '@/lib/play/xp';

/** The Daily One-Shot: one typed predict puzzle a day, the same for everyone, four tries. */

/** Puzzle number 1 is this IST day (`playDay` gives UTC midnight of the IST date). */
const LAUNCH_DAY_MS = Date.UTC(2026, 11, 1);
const DAY_MS = 86_400_000;
export const MAX_TRIES = 4;
export const ONE_SHOT_XP = 5;

const POOL = PREDICT_ITEMS.filter((i) => i.oneShot).sort((a, b) => a.key.localeCompare(b.key));

type Guess = { text: string; correct: boolean };

/** Puzzle numbers count days from the launch day; a day before it reads as number 1. */
export const puzzleNumber = (day: Date) =>
  Math.max(1, Math.round((day.getTime() - LAUNCH_DAY_MS) / DAY_MS) + 1);

/** The item of a puzzle number: every item once, in a fresh order each round, then again. */
export function itemRefFor(number: number): string {
  const round = Math.floor((number - 1) / POOL.length);
  return shuffle(POOL, seeded(round))[(number - 1) % POOL.length].key;
}

/** FNV-1a: a stable, non-negative integer from a string. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 1;
}

/** Each learner's own variant, so a forwarded answer fails. */
export const variantFor = (userId: string, puzzleId: string) => hash(`${userId}:${puzzleId}`);

/** What a guess is compared as: trimmed, spaces collapsed, one pair of surrounding quotes dropped, lower case. */
export function normalise(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  const quoted = t.length >= 2 && '\'"`'.includes(t[0]) && t[t.length - 1] === t[0];
  return (quoted ? t.slice(1, -1).trim() : t).toLowerCase();
}

/** Today's puzzle, created on the first request. Two requests at once still make one row. */
async function todaysPuzzle(day: Date): Promise<DailyPuzzle> {
  const where = { kind_day: { kind: 'PREDICT' as const, day } };
  const found = await prisma.dailyPuzzle.findUnique({ where });
  if (found) return found;
  const number = puzzleNumber(day);
  await prisma.dailyPuzzle.createMany({
    data: [{ kind: 'PREDICT', day, number, ref: itemRefFor(number) }],
    skipDuplicates: true,
  });
  return prisma.dailyPuzzle.findUniqueOrThrow({ where });
}

function itemOf(puzzle: DailyPuzzle, variant: number) {
  const item = PREDICT_ITEMS.find((i) => i.key === puzzle.ref);
  if (!item) throw notFound('Puzzle not found');
  return { item, variant: item.variants[variant % item.variants.length] };
}

const stateOf = (a: DailyPuzzleAttempt | null): OneShotState =>
  !a ? 'new' : !a.finishedAt ? 'playing' : a.solved ? 'solved' : 'failed';

function view(puzzle: DailyPuzzle, userId: string, a: DailyPuzzleAttempt | null): OneShotDTO {
  const { item, variant } = itemOf(puzzle, a?.variant ?? variantFor(userId, puzzle.id));
  const guesses = (a?.guesses ?? []) as unknown as Guess[];
  const state = stateOf(a);
  const dto: OneShotDTO = {
    number: puzzle.number,
    day: dayKey(puzzle.day),
    title: item.title,
    code: variant.code,
    tries: guesses.length,
    maxTries: MAX_TRIES,
    guesses,
    hints: item.hints.slice(0, guesses.filter((g) => !g.correct).length),
    state,
  };
  if (state === 'solved' || state === 'failed') {
    const squares = guesses.map((g) => (g.correct ? '\u{1F7E9}' : '\u{1F7E5}')).join('');
    dto.output = variant.output;
    dto.explanation = item.explanation;
    dto.share = `North #${puzzle.number} ${state === 'solved' ? guesses.length : 'X'}/${MAX_TRIES}\n${squares}`;
  }
  return dto;
}

const attemptOf = (puzzleId: string, userId: string) =>
  prisma.dailyPuzzleAttempt.findUnique({ where: { puzzleId_userId: { puzzleId, userId } } });

/** Today's puzzle for this learner. Never writes an attempt. */
export async function readOneShot(userId: string): Promise<OneShotDTO> {
  const puzzle = await todaysPuzzle(playDay(new Date()));
  return view(puzzle, userId, await attemptOf(puzzle.id, userId));
}

/** The line the play home shows. */
export async function readOneShotSummary(userId: string) {
  const puzzle = await todaysPuzzle(playDay(new Date()));
  const a = await attemptOf(puzzle.id, userId);
  return { number: puzzle.number, state: stateOf(a), tries: a?.tries ?? 0 };
}

/**
 * One guess. A miss shows the next hint, the fourth miss ends the puzzle, and a
 * solve pays once whatever the number of tries. A finished puzzle, or a `number`
 * that is not today's, is a 409.
 */
export async function guessOneShot(userId: string, text: string, number: number): Promise<OneShotDTO> {
  // The clock is read once: the puzzle looked up and the attempt written belong to the same day.
  const now = new Date();
  const puzzle = await todaysPuzzle(playDay(now));
  // A page left open past midnight still shows yesterday's puzzle: its guess must not count for today's.
  if (puzzle.number !== number) throw conflict('A new puzzle has started.');
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId); // two tabs cannot both spend the same try
    const before = await tx.dailyPuzzleAttempt.findUnique({
      where: { puzzleId_userId: { puzzleId: puzzle.id, userId } },
    });
    if (before?.finishedAt) throw conflict('Today’s puzzle is finished.');
    const variantSeed = before?.variant ?? variantFor(userId, puzzle.id);
    const { variant } = itemOf(puzzle, variantSeed);

    const correct = normalise(text) === normalise(variant.output);
    const guesses = [...((before?.guesses ?? []) as unknown as Guess[]), { text, correct }];
    const done = correct || guesses.length >= MAX_TRIES;
    const paid = done
      ? (
          await awardPractice(tx, userId, {
            action: 'play.oneshot',
            xp: correct ? ONE_SHOT_XP : 0,
            details: { puzzleId: puzzle.id },
          })
        ).paid
      : 0;
    const data = {
      guesses,
      tries: guesses.length,
      solved: correct,
      finishedAt: done ? now : null,
      xpAwarded: paid,
    };
    const saved = await tx.dailyPuzzleAttempt.upsert({
      where: { puzzleId_userId: { puzzleId: puzzle.id, userId } },
      create: { puzzleId: puzzle.id, userId, variant: variantSeed, ...data },
      update: data,
    });
    return { ...view(puzzle, userId, saved), xp: paid };
  });
}
