import { describe, expect, it } from 'vitest';

import { ghostOf, type GhostRow } from './ghost';

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 3_600_000;

/** A sitting that began at `start` (ms after T0): each spec is [tests passed, elapsed ms]. */
function sitting(start: number, ...specs: Array<[passed: number | null, ms: number | null]>): GhostRow[] {
  return specs.map(([passedCount, elapsedMs]) => ({
    passedCount,
    total: 5,
    elapsedMs,
    createdAt: new Date(T0 + start + (elapsedMs ?? 0)).toISOString(),
  }));
}
/** The endpoint's order: newest first. */
const history = (...rows: GhostRow[][]) =>
  rows.flat().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

describe('ghostOf', () => {
  it('gives no ghost without rows, without times, or when nothing passed', () => {
    expect(ghostOf([], null)).toBeNull();
    expect(ghostOf(history(sitting(0, [3, null], [4, null])), null)).toBeNull();
    expect(ghostOf(history(sitting(0, [0, 1000], [0, 2000])), null)).toBeNull();
  });

  it('records the first moment each higher pass count was reached', () => {
    const g = ghostOf(history(sitting(0, [1, 1000], [1, 2000], [3, 5000], [2, 6000], [4, 9000])), null);
    expect(g?.marks).toEqual([
      { passed: 1, total: 5, atMs: 1000 },
      { passed: 3, total: 5, atMs: 5000 },
      { passed: 4, total: 5, atMs: 9000 },
    ]);
  });

  it('never makes the sitting in progress its own ghost', () => {
    const rows = history(sitting(0, [2, 1000], [4, 3000]), sitting(HOUR, [1, 500], [2, 900]));
    expect(ghostOf(rows, T0 + HOUR)?.marks.at(-1)).toEqual({ passed: 4, total: 5, atMs: 3000 });
    expect(ghostOf(history(sitting(0, [2, 1000])), T0)).toBeNull();
  });

  it('keeps the newest stored sitting as the ghost when this sitting has not submitted yet', () => {
    const rows = history(sitting(0, [1, 100], [3, 400]));
    expect(ghostOf(rows, T0 + HOUR)?.marks.map((m) => m.passed)).toEqual([1, 3]);
  });

  it('does not merge a later sitting whose first submit comes at a higher time', () => {
    const rows = history(sitting(0, [1, 1000], [2, 2000]), sitting(HOUR, [3, 90_000]));
    expect(ghostOf(rows, null)?.marks).toEqual([{ passed: 3, total: 5, atMs: 90_000 }]);
    expect(ghostOf(rows, T0 + HOUR)?.marks.at(-1)?.passed).toBe(2);
  });

  it('keeps two tabs open at once apart', () => {
    const rows = history(sitting(0, [1, 10_000], [2, 600_000]), sitting(300_000, [4, 20_000], [4, 30_000]));
    expect(ghostOf(rows, null)?.marks).toEqual([{ passed: 4, total: 5, atMs: 20_000 }]);
  });

  it('treats rows whose derived starts are within two minutes as one sitting', () => {
    const rows = history(sitting(0, [1, 1000]), sitting(60_000, [3, 5000]));
    expect(ghostOf(rows, null)?.marks.map((m) => m.passed)).toEqual([1, 3]);
  });

  it('picks the sitting with the most passes, the fastest on a tie', () => {
    const rows = history(sitting(0, [3, 9000]), sitting(HOUR, [3, 5000]), sitting(2 * HOUR, [2, 100]));
    expect(ghostOf(rows, T0 + 2 * HOUR)?.marks.at(-1)).toEqual({ passed: 3, total: 5, atMs: 5000 });
  });

  it('breaks an equal-time tie by keeping the first found, and uses each row own total', () => {
    const a = sitting(0, [2, 1000]);
    const b = sitting(HOUR, [2, 1000]);
    b[0].total = 7;
    const g = ghostOf(history(a, b), null);
    expect(g?.marks).toHaveLength(1);
    expect(g?.marks[0].total).toBe(5);
  });

  it('ignores rows from before times were kept', () => {
    const rows = history(sitting(0, [5, null], [2, 1000]));
    expect(ghostOf(rows, null)?.marks).toEqual([{ passed: 2, total: 5, atMs: 1000 }]);
  });
});
