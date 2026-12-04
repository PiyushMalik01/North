/**
 * Pure maths of the Ranked Set: rating, tiers, seasons and the "Called it" title.
 * No database and no Prisma import.
 */

import { dayKey, playDay, playDayStart } from '@/lib/play/rules';

/** Every number of the Ranked Set, in one place. */
export const RANKED = {
  setSize: 10,
  startRating: 1000,
  /** How far one set can move the rating per unit of surprise. */
  kFactor: 16,
  /** Points a question is worth: score is right answers times this. */
  pointsPerAnswer: 10,
  /** "Called it": the score is within this many points of the prediction. */
  calledWithin: 5,
  /** A question's difficulty rating, by its skill node's difficulty. */
  difficulty: { BEGINNER: 900, INTERMEDIATE: 1100, ADVANCED: 1300 },
} as const;

/** Best tier first. Names are placeholders. */
export const TIERS = [
  { name: 'Diamond', from: 1450 },
  { name: 'Platinum', from: 1300 },
  { name: 'Gold', from: 1150 },
  { name: 'Silver', from: 1000 },
  { name: 'Bronze', from: 0 },
] as const;

export const tierOf = (rating: number): string =>
  TIERS.find((t) => rating >= t.from)?.name ?? 'Bronze';

/** Chance of a right answer to a question of `difficulty` at `rating` (Elo). */
export const expectedResult = (rating: number, difficulty: number): number =>
  1 / (1 + 10 ** ((difficulty - rating) / 400));

/** The rating after a set: `results[i]` answers a question rated `difficulties[i]`. Never below 0. */
export function ratingAfter(
  rating: number,
  difficulties: readonly number[],
  results: readonly boolean[]
): number {
  const surprise = difficulties.reduce(
    (sum, d, i) => sum + (results[i] ? 1 : 0) - expectedResult(rating, d),
    0
  );
  return Math.max(0, rating + Math.round(RANKED.kFactor * surprise));
}

export const scoreOf = (right: number): number => right * RANKED.pointsPerAnswer;

/** The IST calendar month of `at`, as `YYYY-MM`. */
export const seasonOf = (at: Date): string => dayKey(playDay(at)).slice(0, 7);

/** The instant the season of `at` began (IST midnight of the 1st). */
export function seasonStart(at: Date): Date {
  const day = playDay(at);
  return playDayStart(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1)));
}

/** The rating a set starts from: the last one carried over, halfway to 1000 after a season change. */
export function openingRating(
  last: { rating: number; startedAt: Date } | null,
  now: Date
): number {
  if (!last) return RANKED.startRating;
  if (seasonOf(last.startedAt) === seasonOf(now)) return last.rating;
  return Math.round((last.rating + RANKED.startRating) / 2);
}

export const isCalled = (score: number, predicted: number): boolean =>
  Math.abs(score - predicted) <= RANKED.calledWithin;

/**
 * The "Called it" title, from finished sets newest first: held when a called set
 * comes before any over-prediction. An under-prediction neither earns nor loses it.
 */
export function calledItHeld(finished: readonly { score: number; predicted: number }[]): boolean {
  for (const e of finished) {
    if (isCalled(e.score, e.predicted)) return true;
    if (e.predicted > e.score + RANKED.calledWithin) return false;
  }
  return false;
}

/** The marker a ranked prompt carries in its stored `answer`: the entry id. */
export const rankedOf = (answer: unknown): string | null => {
  const id = (answer as { ranked?: unknown } | null)?.ranked;
  return typeof id === 'string' ? id : null;
};

/** The difficulty rating stored with a ranked prompt when the set was drawn. */
export const levelOf = (answer: unknown): number =>
  (answer as { level?: number } | null)?.level ?? RANKED.difficulty.BEGINNER;

/** A 32-bit seed from text (FNV-1a), for the draw of a learner's week. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
