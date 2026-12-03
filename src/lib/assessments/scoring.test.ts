import { describe, expect, it } from 'vitest';
import { countCorrect, isLate, scorePercent, shuffle, xpOwed } from './scoring';

describe('assessment scoring', () => {
  it('counts only matching answers', () => {
    expect(countCorrect([1, null, 2], [1, 0, 3])).toBe(1);
  });

  it('weights sections and normalises when weights do not add up to 100', () => {
    const full = [
      { weight: 25, score: 4, maxScore: 4 },
      { weight: 25, score: 2, maxScore: 4 },
      { weight: 50, score: 100, maxScore: 100 },
    ];
    expect(scorePercent(full)).toBe(87);
    expect(scorePercent([{ weight: 100, score: 70, maxScore: 100 }])).toBe(70);
    expect(
      scorePercent([
        { weight: 1, score: 1, maxScore: 2 },
        { weight: 1, score: 2, maxScore: 2 },
      ])
    ).toBe(75);
  });

  it('pays only the improvement and never a negative amount', () => {
    expect(xpOwed(100, 80, 0)).toBe(80);
    expect(xpOwed(100, 100, 80)).toBe(20);
    expect(xpOwed(100, 70, 80)).toBe(0);
  });

  it('allows ten seconds of grace on a timed section only', () => {
    const start = new Date('2026-01-01T00:00:00Z');
    expect(isLate(start, new Date('2026-01-01T00:01:10Z'), 60)).toBe(false);
    expect(isLate(start, new Date('2026-01-01T00:01:11Z'), 60)).toBe(true);
    expect(isLate(start, new Date('2027-01-01T00:00:00Z'), null)).toBe(false);
  });

  it('shuffles without losing items', () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});
