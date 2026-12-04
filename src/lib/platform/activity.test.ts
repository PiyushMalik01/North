import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  activeCount,
  dayKey,
  lastDays,
  longestStreak,
  relativeTime,
  shiftDay,
  total,
  weekdayOf,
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

  it('lets a frozen day bridge two runs without adding to the count', () => {
    const log: ActivityLog = {
      '2026-08-01': day(),
      '2026-08-02': day(),
      '2026-08-04': day(),
    };
    expect(longestStreak(log)).toBe(2);
    expect(longestStreak(log, ['2026-08-03'])).toBe(3);
  });

  it('adds nothing for a frozen day at the start or the end of a run', () => {
    const log: ActivityLog = { '2026-08-02': day(), '2026-08-03': day() };
    expect(longestStreak(log, ['2026-08-01', '2026-08-04'])).toBe(2);
  });

  it('counts a frozen day that is also active once', () => {
    const log: ActivityLog = { '2026-08-01': day(), '2026-08-02': day(), '2026-08-03': day() };
    expect(longestStreak(log, ['2026-08-02'])).toBe(3);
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
  it('is the IST day, zero padded', () => {
    expect(dayKey(new Date('2026-01-05T12:00:00Z'))).toBe('2026-01-05');
  });

  it('turns over at 18:30 UTC', () => {
    expect(dayKey(new Date('2026-01-05T18:29:59Z'))).toBe('2026-01-05');
    expect(dayKey(new Date('2026-01-05T18:30:00Z'))).toBe('2026-01-06');
  });
});

describe('day keys in any browser zone', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never read the local zone', () => {
    const local = [
      'getDate',
      'getDay',
      'getMonth',
      'getFullYear',
      'getHours',
      'setDate',
      'getTimezoneOffset',
    ] as const;
    for (const m of local) {
      vi.spyOn(Date.prototype, m).mockImplementation(() => {
        throw new Error(`read the local zone via ${m}`);
      });
    }
    expect(dayKey(new Date('2026-08-20T20:00:00Z'))).toBe('2026-08-21');
    expect(shiftDay('2026-03-08', 1)).toBe('2026-03-09');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(lastDays(3, '2026-08-20')).toEqual(['2026-08-18', '2026-08-19', '2026-08-20']);
    expect(weekdayOf('2026-08-20')).toBe(4);
  });
});
