import { describe, it, expect } from 'vitest';
import {
  activeCount,
  dayKey,
  lastDays,
  longestStreak,
  record,
  relativeTime,
  shiftDay,
  streakFrom,
  total,
  type ActivityLog,
} from './activity';

const D = '2026-08-20';
const day = (xp = 10, materials = 1) => ({ xp, materials, proves: 0, quests: 0, minutes: 12 });

describe('shiftDay', () => {
  it('moves forward and back across a month boundary', () => {
    expect(shiftDay('2026-08-31', 1)).toBe('2026-09-01');
    expect(shiftDay('2026-09-01', -1)).toBe('2026-08-31');
  });

  it('is a no-op at 0', () => {
    expect(shiftDay(D, 0)).toBe(D);
  });
});

describe('lastDays', () => {
  it('returns `count` keys, oldest first, ending on today', () => {
    const keys = lastDays(3, D);
    expect(keys).toEqual(['2026-08-18', '2026-08-19', '2026-08-20']);
  });
});

describe('record', () => {
  it('accumulates onto an existing day without mutating the log', () => {
    const before: ActivityLog = { [D]: day(10) };
    const after = record(before, { xp: 5, materials: 1, minutes: 3 }, D);
    expect(after[D].xp).toBe(15);
    expect(after[D].materials).toBe(2);
    expect(after[D].minutes).toBe(15);
    expect(before[D].xp).toBe(10);
  });

  it('creates the day when it is the first activity', () => {
    expect(record({}, { xp: 7 }, D)[D]).toEqual({
      xp: 7,
      materials: 0,
      proves: 0,
      quests: 0,
      minutes: 0,
    });
  });
});

describe('streakFrom', () => {
  it('is 0 with no activity', () => {
    expect(streakFrom({}, D)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    const log: ActivityLog = {
      '2026-08-18': day(),
      '2026-08-19': day(),
      '2026-08-20': day(),
    };
    expect(streakFrom(log, D)).toBe(3);
  });

  it('still counts a streak that ends yesterday, so mornings do not reset it', () => {
    const log: ActivityLog = { '2026-08-18': day(), '2026-08-19': day() };
    expect(streakFrom(log, D)).toBe(2);
  });

  it('breaks once a whole day is empty', () => {
    const log: ActivityLog = { '2026-08-17': day(), '2026-08-19': day(), '2026-08-20': day() };
    expect(streakFrom(log, D)).toBe(2);
  });

  it('does not count a day whose row exists but is empty', () => {
    const log: ActivityLog = {
      '2026-08-20': { xp: 0, materials: 0, proves: 0, quests: 0, minutes: 0 },
    };
    expect(streakFrom(log, D)).toBe(0);
  });
});

describe('longestStreak', () => {
  it('finds the longest run anywhere in the log', () => {
    const log: ActivityLog = {
      '2026-08-01': day(),
      '2026-08-02': day(),
      '2026-08-03': day(),
      '2026-08-10': day(),
      '2026-08-20': day(),
    };
    expect(longestStreak(log)).toBe(3);
  });

  it('is 0 for an empty log', () => {
    expect(longestStreak({})).toBe(0);
  });
});

describe('total and activeCount', () => {
  const log: ActivityLog = {
    '2026-08-19': { xp: 10, materials: 1, proves: 1, quests: 0, minutes: 20 },
    '2026-08-20': { xp: 5, materials: 2, proves: 0, quests: 1, minutes: 10 },
  };

  it('sums the requested days only', () => {
    expect(total(log, ['2026-08-19', '2026-08-20'])).toEqual({
      xp: 15,
      materials: 3,
      proves: 1,
      quests: 1,
      minutes: 30,
    });
  });

  it('treats missing days as zero', () => {
    expect(total(log, ['2026-07-01']).xp).toBe(0);
  });

  it('counts only days with something in them', () => {
    expect(activeCount(log, lastDays(7, D))).toBe(2);
  });
});

describe('relativeTime', () => {
  const now = new Date('2026-08-20T12:00:00Z').getTime();

  it('reads coarsely, not to the second', () => {
    expect(relativeTime(now - 30_000, now)).toBe('just now');
    expect(relativeTime(now - 5 * 60_000, now)).toBe('5m ago');
    expect(relativeTime(now - 3 * 3_600_000, now)).toBe('3h ago');
    expect(relativeTime(now - 2 * 86_400_000, now)).toBe('2d ago');
    expect(relativeTime(now - 21 * 86_400_000, now)).toBe('3w ago');
  });
});

describe('dayKey', () => {
  it('formats the local date, zero padded', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
