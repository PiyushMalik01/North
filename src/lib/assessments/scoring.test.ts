import { describe, expect, it } from 'vitest';
import { countCorrect, isLate, pastDeadline, scorePercent, shuffle, xpOwed } from './scoring';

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

  describe('with a coding section', () => {
    const three = (w: [number, number, number]) => [
      { weight: w[0], score: 3, maxScore: 4 },
      { weight: w[1], score: 1, maxScore: 4 },
      { weight: w[2], score: 60, maxScore: 100 },
    ];

    it('keeps the number the three sections gave before', () => {
      expect(scorePercent(three([25, 25, 50]))).toBe(55);
    });

    it('gives the same number when a four-section test loses its coding section', () => {
      expect(scorePercent(three([15, 15, 30]))).toBe(scorePercent(three([25, 25, 50])));
    });

    it('weights the coding section by tests passed', () => {
      const sections = [...three([15, 15, 30]), { weight: 40, score: 2, maxScore: 4 }];
      // 11.25 + 3.75 + 18 + 20
      expect(scorePercent(sections)).toBe(53);
    });

    it('never lets a section count for more than its weight', () => {
      expect(
        scorePercent([
          { weight: 50, score: 9, maxScore: 4 },
          { weight: 50, score: -3, maxScore: 4 },
        ])
      ).toBe(50);
    });

    it('rounds down at the pass boundary', () => {
      const sections = [
        { weight: 15, score: 3, maxScore: 4 },
        { weight: 15, score: 4, maxScore: 4 },
        { weight: 30, score: 90, maxScore: 100 },
        { weight: 40, score: 33, maxScore: 80 },
      ];
      // 11.25 + 15 + 27 + 16.5 = 69.75: not a pass at 70
      expect(scorePercent(sections)).toBe(69);
      sections[3].score = 34; // 70.25
      expect(scorePercent(sections)).toBe(70);
    });
  });

  describe('pastDeadline', () => {
    const deadline = new Date('2026-12-04T10:00:00Z');
    it('allows the grace and nothing more, and never expires an untimed attempt', () => {
      expect(pastDeadline(deadline, new Date('2026-12-04T10:00:10Z'))).toBe(false);
      expect(pastDeadline(deadline, new Date('2026-12-04T10:00:10.001Z'))).toBe(true);
      expect(pastDeadline(null, new Date('2099-01-01T00:00:00Z'))).toBe(false);
    });
  });
});
