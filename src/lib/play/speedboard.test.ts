import { describe, expect, it } from 'vitest';
import { rankOf } from '@/lib/play/speedboard';

const e = (solved: number, tries: number, ms: number, calm = false) => ({ solved, tries, ms, calm });

describe('rankOf', () => {
  it('ranks by solved, then tries, then time, and ties share a rank', () => {
    const ranks = rankOf([e(3, 5, 90_000), e(4, 9, 200_000), e(3, 5, 60_000), e(3, 5, 60_000), e(0, 0, 0)]);
    expect(ranks).toEqual([4, 1, 2, 2, 5]);
  });

  it('never compares the time of a calm learner', () => {
    const ranks = rankOf([e(2, 4, 999_000, true), e(2, 4, 1_000), e(2, 5, 1_000, true)]);
    expect(ranks).toEqual([1, 1, 3]);
  });

  it('ranks a calm learner by tries against a faster one', () => {
    expect(rankOf([e(2, 3, 900_000, true), e(2, 4, 1_000)])).toEqual([1, 2]);
  });
});
