import { describe, expect, it } from 'vitest';
import {
  advanceStreak,
  dayIndex,
  displayStreak,
  levelFromXp,
  rankFromXp,
  xpIntoLevel,
  XP_PER_LEVEL,
} from './shared';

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

describe('advanceStreak', () => {
  const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`);
  const state = (streak: number, lastActive: Date | null, freezes = 0, longest = streak) => ({
    streak,
    freezes,
    longest,
    lastActive,
  });

  it('starts a streak at 1 when there is no previous activity', () => {
    expect(advanceStreak(state(0, null), day('2026-08-22'))).toEqual({
      streak: 1,
      freezes: 0,
      longest: 1,
      frozenDays: [],
      earnedFreeze: false,
    });
  });

  it('increments when the previous activity was yesterday', () => {
    expect(advanceStreak(state(4, day('2026-08-21')), day('2026-08-22')).streak).toBe(5);
  });

  it('does not double count two events on the same day', () => {
    const r = advanceStreak(state(4, day('2026-08-22'), 1), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 4, freezes: 1, frozenDays: [], earnedFreeze: false });
  });

  it('resets to 1 after a missed day with no freeze, keeping the longest', () => {
    const r = advanceStreak(state(9, day('2026-08-19')), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 1, freezes: 0, longest: 9, frozenDays: [] });
  });

  it('spends one freeze for one missed day and continues the streak', () => {
    const r = advanceStreak(state(4, day('2026-08-20'), 1), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 5, freezes: 0, frozenDays: ['2026-08-21'] });
  });

  it('spends two freezes for two missed days', () => {
    const r = advanceStreak(state(4, day('2026-08-19'), 2), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 5, freezes: 0, frozenDays: ['2026-08-20', '2026-08-21'] });
  });

  it('restarts and spends nothing when two days are missed with one freeze', () => {
    const r = advanceStreak(state(4, day('2026-08-19'), 1), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 1, freezes: 1, longest: 4, frozenDays: [] });
  });

  it('earns a freeze at 7 and at 14', () => {
    const at7 = advanceStreak(state(6, day('2026-08-21')), day('2026-08-22'));
    expect(at7).toMatchObject({ streak: 7, freezes: 1, earnedFreeze: true });
    const at14 = advanceStreak(state(13, day('2026-08-21'), 1), day('2026-08-22'));
    expect(at14).toMatchObject({ streak: 14, freezes: 2, earnedFreeze: true });
  });

  it('never holds more than two freezes', () => {
    const r = advanceStreak(state(20, day('2026-08-21'), 2), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 21, freezes: 2, earnedFreeze: false });
  });

  it('earns on the day a freeze is spent when that day reaches a multiple of 7', () => {
    const r = advanceStreak(state(6, day('2026-08-20'), 1), day('2026-08-22'));
    expect(r).toMatchObject({ streak: 7, freezes: 1, earnedFreeze: true });
  });

  it('raises longest only when the streak passes it', () => {
    expect(advanceStreak(state(3, day('2026-08-21'), 0, 10), day('2026-08-22')).longest).toBe(10);
    expect(advanceStreak(state(10, day('2026-08-21'), 0, 10), day('2026-08-22')).longest).toBe(11);
  });

  it('counts IST calendar days, not 24-hour windows', () => {
    // 18:29:59 UTC is the last second of an IST day, 18:30:00 UTC the first of the next.
    const late = new Date('2026-08-21T18:29:59.000Z');
    const early = new Date('2026-08-21T18:30:00.000Z');
    expect(advanceStreak(state(2, late), early).streak).toBe(3);
    const sameDay = advanceStreak(state(2, early), new Date('2026-08-22T18:29:59.000Z'));
    expect(sameDay.streak).toBe(2);
  });

  it('keeps a streak earned on consecutive UTC days across the switch', () => {
    // Two IST days apart, one UTC day apart, last active before the grace ends.
    const last = new Date('2026-12-10T10:00:00.000Z');
    const kept = advanceStreak(state(6, last), new Date('2026-12-11T19:00:00.000Z'));
    expect(kept).toMatchObject({ streak: 7, frozenDays: [] });
    expect(advanceStreak(state(6, last), new Date('2026-12-12T19:00:00.000Z')).streak).toBe(1);
  });

  it('resets for the same gap once the grace has ended', () => {
    const last = new Date('2026-12-21T10:00:00.000Z');
    expect(advanceStreak(state(6, last), new Date('2026-12-22T19:00:00.000Z')).streak).toBe(1);
  });

  it('never returns 0 for an account that has been active', () => {
    expect(advanceStreak(state(0, day('2026-08-22')), day('2026-08-22')).streak).toBe(1);
  });
});

describe('displayStreak', () => {
  const last = new Date('2026-12-21T10:00:00.000Z'); // IST day 21st
  const show = (freezes: number, now: string) =>
    displayStreak({ streak: 5, freezes, lastActive: last }, new Date(now));

  it('shows the stored streak today and the day after', () => {
    expect(show(0, '2026-12-21T12:00:00.000Z')).toBe(5);
    expect(show(0, '2026-12-22T18:29:59.000Z')).toBe(5);
  });

  it('drops to 0 from the IST midnight a second day is missed', () => {
    expect(show(0, '2026-12-22T18:30:00.000Z')).toBe(0);
  });

  it('holds while freezes cover every missed day so far', () => {
    expect(show(1, '2026-12-22T18:30:00.000Z')).toBe(5);
    expect(show(1, '2026-12-23T18:29:59.000Z')).toBe(5);
    expect(show(1, '2026-12-23T18:30:00.000Z')).toBe(0);
    expect(show(2, '2026-12-23T18:30:00.000Z')).toBe(5);
  });

  it('is 0 for an account that was never active', () => {
    expect(displayStreak({ streak: 3, freezes: 2, lastActive: null }, new Date())).toBe(0);
  });

  it('agrees with advanceStreak: a shown streak continues, a 0 restarts', () => {
    for (const now of ['2026-12-22T18:29:59.000Z', '2026-12-22T18:30:00.000Z', '2026-12-23T18:30:00.000Z']) {
      for (const freezes of [0, 1, 2]) {
        const shown = show(freezes, now) > 0;
        const next = advanceStreak({ streak: 5, freezes, longest: 5, lastActive: last }, new Date(now));
        expect(next.streak > 1).toBe(shown);
      }
    }
  });
});

describe('dayIndex', () => {
  it('turns over at 18:30 UTC', () => {
    const before = dayIndex(new Date('2026-12-21T18:29:59.999Z'));
    expect(dayIndex(new Date('2026-12-21T18:30:00.000Z'))).toBe(before + 1);
  });
});
