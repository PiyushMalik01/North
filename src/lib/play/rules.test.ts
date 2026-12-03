import { describe, expect, it } from 'vitest';
import {
  answerWindow,
  auraOf,
  bestRun,
  capPay,
  dayKey,
  dimAfter,
  echoAfter,
  firstEcho,
  firstEchoes,
  isLate,
  isRelightDay,
  playDay,
  playDayStart,
  rankCandidates,
  seeded,
  titlesOf,
  trailingRun,
} from '@/lib/play/rules';

const at = (iso: string) => new Date(iso);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe('play day', () => {
  it('turns at midnight IST, which is 18:30 UTC', () => {
    expect(dayKey(playDay(at('2026-12-03T18:29:59.999Z')))).toBe('2026-12-03');
    expect(dayKey(playDay(at('2026-12-03T18:30:00.000Z')))).toBe('2026-12-04');
    expect(dayKey(playDay(at('2026-12-03T00:00:00.000Z')))).toBe('2026-12-03');
  });

  it('starts at the IST midnight instant', () => {
    expect(playDayStart(at('2026-12-04T05:00:00Z')).toISOString()).toBe('2026-12-03T18:30:00.000Z');
    expect(playDayStart(at('2026-12-03T18:30:00Z')).toISOString()).toBe('2026-12-03T18:30:00.000Z');
  });
});

describe('answer window', () => {
  const issued = at('2026-12-03T10:00:00Z');

  it('allows 3 seconds of grace after the window, not one millisecond more', () => {
    expect(isLate(issued, 30_000, new Date(issued.getTime() + 33_000))).toBe(false);
    expect(isLate(issued, 30_000, new Date(issued.getTime() + 33_001))).toBe(true);
  });

  it('is never late without a window', () => {
    expect(isLate(issued, null, new Date(issued.getTime() + DAY))).toBe(false);
  });

  it('triples in calm mode', () => {
    expect(answerWindow(30_000, false)).toBe(30_000);
    expect(answerWindow(30_000, true)).toBe(90_000);
  });
});

describe('practice XP cap', () => {
  it('pays what is left of 150, never less than nothing', () => {
    expect(capPay(3, 0)).toBe(3);
    expect(capPay(3, 149)).toBe(1);
    expect(capPay(3, 150)).toBe(0);
    expect(capPay(3, 170)).toBe(0);
    expect(capPay(0, 10)).toBe(0);
  });
});

describe('echo schedule', () => {
  const now = at('2026-12-03T10:00:00Z');
  /** Due an hour ago, no lapse counted yet. */
  const lit = { rightInARow: 0, dimmedAt: null };
  const due = { dueAt: new Date(now.getTime() - HOUR), lapseCountedFor: null, ...lit };

  it('first comes due a day after the pass', () => {
    expect(firstEcho(now).getTime()).toBe(now.getTime() + DAY);
  });

  it('spreads a backlog of old passes three a day, keeping future due dates', () => {
    const old = (d: number) => new Date(now.getTime() - d * DAY);
    const dates = firstEchoes([old(30), old(20), old(10), old(9), old(5), now], now);
    expect(dates.map((d) => (d.getTime() - now.getTime()) / DAY)).toEqual([0, 0, 0, 1, 1, 1]);
    expect(
      firstEchoes([old(30), old(1), old(0.5)], now).map((d) => (d.getTime() - now.getTime()) / HOUR)
    ).toEqual([0, 0, 12]);
  });

  it('counts at most one lapse per due date', () => {
    const late = { dueAt: new Date(now.getTime() - 49 * HOUR), lapseCountedFor: null, ...lit };
    // Answered more than 48 hours late, right: one lapse, still promoted.
    expect(echoAfter({ box: 2, lapses: 0, ...late }, true, 'think', now)).toMatchObject({
      box: 3,
      lapses: 1,
    });
    // Wrong as well: still one.
    expect(echoAfter({ box: 2, lapses: 0, ...late }, false, 'think', now).lapses).toBe(1);
    // Already counted on a read for this due date: a miss adds nothing.
    const counted = { ...late, lapseCountedFor: late.dueAt };
    expect(echoAfter({ box: 2, lapses: 1, ...counted }, false, 'think', now).lapses).toBe(1);
    // On time and right: none.
    expect(echoAfter({ box: 2, lapses: 0, ...due }, true, 'think', now).lapses).toBe(0);
  });

  it('climbs the boxes 1, 3, 7, 21, 60 days and stays at the top', () => {
    const days = [0, 1, 2, 3, 4].map(
      (box) =>
        (echoAfter({ box, lapses: 0, ...due }, true, 'think', now).dueAt.getTime() -
          now.getTime()) /
        DAY
    );
    expect(days).toEqual([3, 7, 21, 60, 60]);
    expect(echoAfter({ box: 2, lapses: 1, ...due }, true, 'guess', now)).toMatchObject({
      box: 3,
      lapses: 1,
      lastRecalledAt: now,
    });
  });

  it('a miss resets to box 0 for a day, or 12 hours when the learner was sure', () => {
    const miss = echoAfter({ box: 3, lapses: 1, ...due }, false, 'think', now);
    expect(miss).toMatchObject({ box: 0, lapses: 2 });
    expect(miss.dueAt.getTime() - now.getTime()).toBe(DAY);
    expect(miss.lastRecalledAt).toBeUndefined();
    expect(
      echoAfter({ box: 3, lapses: 0, ...due }, false, 'sure', now).dueAt.getTime() - now.getTime()
    ).toBe(12 * HOUR);
  });
});

describe('runs and ranking', () => {
  it('counts the best and the trailing run', () => {
    expect(bestRun([true, true, false, true, true, true, false])).toBe(3);
    expect(trailingRun([true, false, true, true])).toBe(2);
    expect(trailingRun([true, false])).toBe(0);
    expect(bestRun([])).toBe(0);
  });

  it('puts fresh refs before ones seen this week', () => {
    const items = [
      { ref: 'a', skillId: 's' },
      { ref: 'b', skillId: 's' },
      { ref: 'c', skillId: 't' },
    ];
    const ranked = rankCandidates(items, new Set(['a', 'c']), new Map(), seeded(1));
    expect(ranked[0].ref).toBe('b');
  });

  it('draws a weak skill more often', () => {
    const items = [
      { ref: 'weak', skillId: 'w' },
      { ref: 'strong', skillId: 's' },
    ];
    const random = seeded(7);
    let weakFirst = 0;
    for (let i = 0; i < 1000; i++) {
      if (rankCandidates(items, new Set(), new Map([['w', 1]]), random)[0].ref === 'weak')
        weakFirst++;
    }
    expect(weakFirst).toBeGreaterThan(700);
  });
});

describe('dimming', () => {
  const now = at('2026-12-06T10:00:00Z');
  const lit = { lapses: 0, rightInARow: 0, dimmedAt: null };

  it('does not dim on the first lapse, and dims on two in a row', () => {
    const first = dimAfter(lit, 'lapse', now);
    expect(first.dimmedAt).toBeNull();
    const second = dimAfter({ lapses: 1, ...first }, 'lapse', now);
    expect(second).toEqual({ rightInARow: 0, dimmedAt: now });
  });

  it('keeps the first dim time on a later lapse', () => {
    const was = at('2026-11-01T00:00:00Z');
    expect(dimAfter({ lapses: 3, rightInARow: 2, dimmedAt: was }, 'lapse', now)).toEqual({
      rightInARow: 0,
      dimmedAt: was,
    });
  });

  it('a right answer between two lapses prevents dimming', () => {
    const right = dimAfter({ lapses: 1, rightInARow: 0, dimmedAt: null }, 'right', now);
    expect(right.rightInARow).toBe(1);
    expect(dimAfter({ lapses: 1, ...right }, 'lapse', now).dimmedAt).toBeNull();
  });

  it('three right answers relight, and a wrong one during relight resets the run', () => {
    const dim = { lapses: 2, rightInARow: 0, dimmedAt: at('2026-12-01T00:00:00Z') };
    const one = dimAfter(dim, 'right', now);
    const two = dimAfter({ ...dim, ...one }, 'right', now);
    expect(two.dimmedAt).not.toBeNull();
    expect(dimAfter({ ...dim, ...two }, 'right', now)).toEqual({ rightInARow: 3, dimmedAt: null });
    expect(dimAfter({ ...dim, ...two }, 'wrong', now)).toEqual({
      rightInARow: 0,
      dimmedAt: dim.dimmedAt,
    });
  });

  it('echoAfter counts a lapse into the dim rule, but a wrong answer already counted only resets', () => {
    const due = { box: 2, lapses: 1, dueAt: new Date(now.getTime() - HOUR), lapseCountedFor: null };
    expect(echoAfter({ ...due, rightInARow: 0, dimmedAt: null }, false, 'think', now).dimmedAt).toEqual(now);
    const counted = { ...due, lapseCountedFor: due.dueAt, rightInARow: 2, dimmedAt: null };
    expect(echoAfter(counted, false, 'think', now)).toMatchObject({ lapses: 1, rightInARow: 0, dimmedAt: null });
    expect(echoAfter({ ...due, rightInARow: 0, dimmedAt: null }, true, 'think', now).rightInARow).toBe(1);
  });

  it('opens relight on an IST Sunday only', () => {
    expect(isRelightDay(at('2026-12-06T10:00:00Z'))).toBe(true);
    expect(isRelightDay(at('2026-12-05T18:30:00Z'))).toBe(true);
    expect(isRelightDay(at('2026-12-06T18:30:00Z'))).toBe(false);
    expect(isRelightDay(at('2026-12-05T10:00:00Z'))).toBe(false);
  });
});

describe('aura and titles', () => {
  it('sums score and box, halved while dim', () => {
    expect(auraOf([])).toBe(0);
    expect(auraOf([{ score: 85, box: 2, dim: false }])).toBe(9 + 4);
    expect(auraOf([{ score: 85, box: 2, dim: true }])).toBe(6);
    expect(auraOf([{ score: 70, box: 0, dim: false }, { score: 100, box: 4, dim: false }])).toBe(7 + 18);
  });

  it('falls when an echo lapses', () => {
    const before = auraOf([{ score: 80, box: 3, dim: false }]);
    const after = auraOf([{ score: 80, box: 0, dim: false }]);
    expect(after).toBeLessThan(before);
  });

  it('derives the titles', () => {
    const branches = [
      { id: 'b1', name: 'Web', nodeIds: ['a', 'b'] },
      { id: 'b2', name: 'Data', nodeIds: ['c'] },
    ];
    const earned = (passed: string[], memory: Record<string, { box: number; dim: boolean }> = {}) =>
      titlesOf(new Set(passed), branches, new Map(Object.entries(memory)))
        .filter((t) => t.earned)
        .map((t) => t.name);
    expect(earned([])).toEqual([]);
    expect(earned(['a'])).toEqual(['First proof']);
    expect(earned(['a', 'b'])).toEqual(['First proof', 'Web complete']);
    const five = ['a', 'b', 'c', 'd', 'e'];
    const strong = Object.fromEntries(five.map((id) => [id, { box: 2, dim: false }]));
    expect(earned(five, strong)).toContain('Sharp memory');
    expect(earned(five, { ...strong, e: { box: 1, dim: false } })).not.toContain('Sharp memory');
    expect(earned(five, { ...strong, e: { box: 3, dim: true } })).not.toContain('Sharp memory');
    expect(earned(five)).not.toContain('Sharp memory');
    expect(titlesOf(new Set(), branches, new Map())).toHaveLength(4);
  });
});
