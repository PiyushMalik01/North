import { describe, expect, it } from 'vitest';
import { dayIndex, levelFromXp, nextStreak, rankFromXp, xpIntoLevel, XP_PER_LEVEL } from './shared';

describe('levelFromXp', () => {
  it('starts everyone at level 1', () => {
    expect(levelFromXp(0)).toBe(1);
  });

  it('advances one level per XP_PER_LEVEL', () => {
    expect(levelFromXp(XP_PER_LEVEL - 1)).toBe(1);
    expect(levelFromXp(XP_PER_LEVEL)).toBe(2);
    expect(levelFromXp(XP_PER_LEVEL * 3 + 10)).toBe(4);
  });

  it('never reports a level below 1, even if xp somehow goes negative', () => {
    expect(levelFromXp(-500)).toBe(1);
  });
});

describe('xpIntoLevel', () => {
  it('is 0 at the start of a level and near 100 at the end', () => {
    expect(xpIntoLevel(0)).toBe(0);
    expect(xpIntoLevel(XP_PER_LEVEL)).toBe(0);
    expect(xpIntoLevel(XP_PER_LEVEL / 2)).toBe(50);
    expect(xpIntoLevel(XP_PER_LEVEL - 5)).toBe(99);
  });

  it('clamps negative xp rather than returning a negative percentage', () => {
    expect(xpIntoLevel(-100)).toBe(0);
  });
});

describe('rankFromXp', () => {
  it('gives a new account the lowest rank', () => {
    expect(rankFromXp(0)).toBe('Newcomer');
  });

  it('moves up at each threshold and stays at the top beyond the last one', () => {
    expect(rankFromXp(499)).toBe('Newcomer');
    expect(rankFromXp(500)).toBe('Explorer');
    expect(rankFromXp(1500)).toBe('Navigator');
    expect(rankFromXp(10_000)).toBe('Northbound');
    expect(rankFromXp(1_000_000)).toBe('Northbound');
  });
});

describe('nextStreak', () => {
  const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

  it('starts a streak at 1 when there is no previous activity', () => {
    expect(nextStreak(0, null, day('2026-08-22'))).toBe(1);
  });

  it('increments when the previous activity was yesterday', () => {
    expect(nextStreak(4, day('2026-08-21'), day('2026-08-22'))).toBe(5);
  });

  it('does not double count two events on the same day', () => {
    expect(nextStreak(4, day('2026-08-22'), day('2026-08-22'))).toBe(4);
  });

  it('resets to 1 after a missed day', () => {
    expect(nextStreak(9, day('2026-08-19'), day('2026-08-22'))).toBe(1);
  });

  it('counts IST calendar days, not 24-hour windows', () => {
    // 18:29:59 UTC is the last second of an IST day, 18:30:00 UTC the first of the next.
    const late = new Date('2026-08-21T18:29:59.000Z');
    const early = new Date('2026-08-21T18:30:00.000Z');
    expect(nextStreak(2, late, early)).toBe(3);
    expect(
      nextStreak(2, new Date('2026-08-21T18:30:00.000Z'), new Date('2026-08-22T18:29:59.000Z'))
    ).toBe(2);
  });

  it('keeps a streak earned on consecutive UTC days across the switch', () => {
    // Two IST days apart, one UTC day apart, last active before the grace ends.
    const last = new Date('2026-12-10T10:00:00.000Z');
    expect(nextStreak(6, last, new Date('2026-12-11T19:00:00.000Z'))).toBe(7);
    expect(nextStreak(6, last, new Date('2026-12-12T19:00:00.000Z'))).toBe(1);
  });

  it('resets for the same gap once the grace has ended', () => {
    const last = new Date('2026-12-21T10:00:00.000Z');
    expect(nextStreak(6, last, new Date('2026-12-22T19:00:00.000Z'))).toBe(1);
  });

  it('never returns 0 for an account that has been active', () => {
    expect(nextStreak(0, day('2026-08-22'), day('2026-08-22'))).toBe(1);
  });
});

describe('dayIndex', () => {
  it('turns over at 18:30 UTC', () => {
    const before = dayIndex(new Date('2026-08-21T18:29:59.999Z'));
    expect(dayIndex(new Date('2026-08-21T18:30:00.000Z'))).toBe(before + 1);
  });
});
