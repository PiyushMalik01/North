/** Pure scoring maths for assessments: no database, no clock. */

/** A timed section may be handed in this long after its limit, to cover network delay. */
export const GRACE_MS = 10_000;

interface WeightedScore {
  weight: number;
  score: number | null;
  maxScore: number;
}

/** Number of answers equal to the right one. A null answer is never right. */
export function countCorrect(
  answers: readonly (number | null)[],
  correct: readonly (number | null)[]
): number {
  return correct.reduce<number>(
    (n, right, i) => (right !== null && answers[i] === right ? n + 1 : n),
    0
  );
}

/**
 * Whole-test percent, rounded down so 69.75 never counts as a pass mark of 70.
 * Weights that do not add up to 100 are normalised by their sum.
 */
export function scorePercent(sections: readonly WeightedScore[]): number {
  const total = sections.reduce((sum, s) => sum + s.weight, 0);
  if (total === 0) return 0;
  const earned = sections.reduce(
    (sum, s) =>
      // Clamped so a section can never count for more than its weight.
      sum + (s.maxScore > 0 ? s.weight * Math.min(1, Math.max(0, (s.score ?? 0) / s.maxScore)) : 0),
    0
  );
  // The epsilon keeps an exact whole number from flooring to the one below.
  return Math.floor((earned * 100) / total + 1e-9);
}

/** XP still owed: the share of the node's XP earned by the best pass, less what was paid before. */
export function xpOwed(nodeXp: number, bestPassingPercent: number, alreadyPaid: number): number {
  return Math.max(0, Math.round((nodeXp * bestPassingPercent) / 100) - alreadyPaid);
}

export function isLate(startedAt: Date, submittedAt: Date, timeLimitSec: number | null): boolean {
  if (timeLimitSec === null) return false;
  return submittedAt.getTime() > startedAt.getTime() + timeLimitSec * 1000 + GRACE_MS;
}

/** A timed attempt's clock has run out, grace included. An untimed one (null) never does. */
export function pastDeadline(deadlineAt: Date | null, at: Date): boolean {
  return deadlineAt !== null && at.getTime() > deadlineAt.getTime() + GRACE_MS;
}

/** Fisher-Yates on a copy. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
