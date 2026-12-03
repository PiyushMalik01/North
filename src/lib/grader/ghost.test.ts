import { describe, expect, it } from 'vitest';

import { ghostOf, type GhostRow } from './ghost';

let n = 0;
/** Newest first, like the history endpoint: list the rows oldest first and they are reversed. */
function rows(...specs: Array<[passed: number | null, ms: number | null]>): GhostRow[] {
  return specs
    .map(([passedCount, elapsedMs]) => ({
      passedCount,
      total: 5,
      elapsedMs,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, n++)).toISOString(),
    }))
    .reverse();
}
const LONG_AGO = Date.UTC(2030, 0, 1);
const BEFORE_ALL = 0;

describe('ghostOf', () => {
  it('gives no ghost without rows, without times, or when nothing passed', () => {
    expect(ghostOf([], BEFORE_ALL)).toBeNull();
    expect(ghostOf(rows([3, null], [4, null]), LONG_AGO)).toBeNull();
    expect(ghostOf(rows([0, 1000], [0, 2000]), LONG_AGO)).toBeNull();
  });

  it('records the first moment each higher pass count was reached', () => {
    const g = ghostOf(rows([1, 1000], [1, 2000], [3, 5000], [2, 6000], [4, 9000]), LONG_AGO);
    expect(g).toEqual({ marks: [{ passed: 1, atMs: 1000 }, { passed: 3, atMs: 5000 }, { passed: 4, atMs: 9000 }], total: 5 });
  });

  it('never makes the sitting in progress its own ghost', () => {
    const history = rows([2, 1000], [4, 3000], [1, 500], [2, 900]);
    const sittingStart = Date.parse(history[0].createdAt) - 1;
    expect(ghostOf(history, sittingStart)?.marks.at(-1)).toEqual({ passed: 4, atMs: 3000 });
  });

  it('keeps the newest sitting as the ghost when this sitting has not submitted yet', () => {
    const history = rows([1, 100], [3, 400]);
    expect(ghostOf(history, Date.parse(history[0].createdAt) + 1)?.marks).toEqual([
      { passed: 1, atMs: 100 },
      { passed: 3, atMs: 400 },
    ]);
  });

  it('picks the sitting with the most passes, the fastest on a tie', () => {
    const sittings = rows([3, 9000], [1, 100], [3, 5000], [1, 50], [2, 60]);
    const g = ghostOf(sittings, Date.parse(sittings[0].createdAt) - 1);
    expect(g?.marks.at(-1)).toEqual({ passed: 3, atMs: 5000 });
  });

  it('ignores rows from before times were kept', () => {
    const history = rows([5, null], [2, 1000]);
    expect(ghostOf(history, LONG_AGO)?.marks).toEqual([{ passed: 2, atMs: 1000 }]);
  });
});
