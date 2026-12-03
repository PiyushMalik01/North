import { describe, expect, it } from 'vitest';
import {
  calledItHeld,
  expectedResult,
  openingRating,
  ratingAfter,
  seasonOf,
  tierOf,
} from '@/lib/play/ranked-rules';

const ten = <T,>(x: T) => Array.from({ length: 10 }, () => x);

describe('rating', () => {
  it('expects half at equal rating and more against an easier question', () => {
    expect(expectedResult(1000, 1000)).toBe(0.5);
    expect(expectedResult(1000, 900)).toBeGreaterThan(0.5);
  });

  it('moves by 16 per unit of surprise over the ten questions', () => {
    // 1000 vs beginner (900): expected 0.640; ten right adds round(16 * 3.601) = 58.
    expect(ratingAfter(1000, ten('BEGINNER'), ten(true))).toBe(1058);
    expect(ratingAfter(1000, ten('BEGINNER'), ten(false))).toBe(1000 - 102);
    // Equal rating and difficulty: all right is +80, all wrong -80.
    expect(ratingAfter(1100, ten('INTERMEDIATE'), ten(true))).toBe(1180);
    expect(ratingAfter(1100, ten('INTERMEDIATE'), ten(false))).toBe(1020);
  });

  it('mixes difficulties', () => {
    const d = ['BEGINNER', 'ADVANCED'] as const;
    // Expected 0.640 and 0.151: surprise -0.640 + 0.849 = 0.209, times 16 rounds to 3.
    expect(ratingAfter(1000, d, [false, true])).toBe(1003);
  });

  it('never goes below 0', () => {
    expect(ratingAfter(0, ten('BEGINNER'), ten(false))).toBe(0);
  });
});

describe('tiers', () => {
  it.each([
    [0, 'Bronze'],
    [999, 'Bronze'],
    [1000, 'Silver'],
    [1149, 'Silver'],
    [1150, 'Gold'],
    [1299, 'Gold'],
    [1300, 'Platinum'],
    [1449, 'Platinum'],
    [1450, 'Diamond'],
  ])('%i is %s', (rating, tier) => expect(tierOf(rating)).toBe(tier));
});

describe('season', () => {
  const now = new Date('2026-12-10T00:00:00Z');
  it('continues inside the month and soft resets across it', () => {
    expect(openingRating(null, now)).toBe(1000);
    expect(openingRating({ rating: 1300, startedAt: new Date('2026-12-01T00:00:00Z') }, now)).toBe(1300);
    expect(openingRating({ rating: 1300, startedAt: new Date('2026-11-20T00:00:00Z') }, now)).toBe(1150);
    expect(openingRating({ rating: 801, startedAt: new Date('2026-11-20T00:00:00Z') }, now)).toBe(901);
  });

  it('is the IST month', () => {
    expect(seasonOf(new Date('2026-11-30T18:29:59Z'))).toBe('2026-11');
    expect(seasonOf(new Date('2026-11-30T18:30:00Z'))).toBe('2026-12');
  });
});

describe('Called it', () => {
  const hit = { score: 70, predicted: 70 };
  const over = { score: 40, predicted: 70 };
  const under = { score: 90, predicted: 50 };

  it('is held when a called set comes before any over-prediction', () => {
    expect(calledItHeld([hit])).toBe(true);
    expect(calledItHeld([under, hit, over])).toBe(true);
    expect(calledItHeld([{ score: 70, predicted: 75 }])).toBe(true);
  });

  it('is lost by a later over-prediction and earned again by a new call', () => {
    expect(calledItHeld([over, hit])).toBe(false);
    expect(calledItHeld([hit, over, hit])).toBe(true);
    expect(calledItHeld([{ score: 70, predicted: 76 }, hit])).toBe(false);
  });

  it('an under-prediction changes nothing', () => {
    expect(calledItHeld([under])).toBe(false);
    expect(calledItHeld([])).toBe(false);
  });
});
