import { shuffle } from '@/lib/assessments/scoring';
import { BUG_HUNT_ITEMS } from '@/lib/play/items';
import { puzzleNumber } from '@/lib/play/oneshot';
import { playDay, seeded } from '@/lib/play/rules';

/** Which bug is the Daily Bug of a day. Apart from `dailybug.ts` so the bug hunt card can read it. */

// shortcut: the rotation depends on the pool's size and key order, so adding or removing a bug
// reshuffles the days not yet played (played days keep their stored ref), fine until the pool settles.
const POOL = BUG_HUNT_ITEMS.map((i) => i.key).sort();

/** The bug of a puzzle number: every bug once, in a fresh order each round, then again. */
export function bugRefFor(number: number, pool: readonly string[] = POOL): string {
  const round = Math.floor((number - 1) / pool.length);
  return shuffle([...pool], seeded(round))[(number - 1) % pool.length];
}

/** The bug of the IST day of `now`: never dealt in the arcade or the Stack on that day. */
export const todaysBugRef = (now: Date) => bugRefFor(puzzleNumber(playDay(now)));
