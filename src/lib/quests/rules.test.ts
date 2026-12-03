import { describe, expect, it } from 'vitest';
import { periodBounds, stateOf } from './rules';

const iso = (d: Date | null) => d?.toISOString();

describe('periodBounds', () => {
  // 2026-12-03 is a Thursday.
  const thursday = new Date('2026-12-03T15:30:00Z');

  it('runs a day from UTC midnight', () => {
    const { start, end } = periodBounds('daily', thursday);
    expect([iso(start), iso(end)]).toEqual([
      '2026-12-03T00:00:00.000Z',
      '2026-12-04T00:00:00.000Z',
    ]);
  });

  it('starts the week on Monday', () => {
    const { start, end } = periodBounds('weekly', thursday);
    expect([iso(start), iso(end)]).toEqual([
      '2026-11-30T00:00:00.000Z',
      '2026-12-07T00:00:00.000Z',
    ]);
  });

  it('keeps Monday and Sunday in the right week', () => {
    expect(iso(periodBounds('weekly', new Date('2026-11-30T00:00:00Z')).start)).toBe(
      '2026-11-30T00:00:00.000Z'
    );
    expect(iso(periodBounds('weekly', new Date('2026-12-06T23:59:59Z')).start)).toBe(
      '2026-11-30T00:00:00.000Z'
    );
  });

  it('never resets a once quest', () => {
    expect(periodBounds('once', thursday)).toEqual({ start: null, end: null });
  });
});

describe('stateOf', () => {
  const start = new Date('2026-12-03T00:00:00Z');

  it('is claimed only when the claim is inside the period', () => {
    expect(stateOf(2, 2, new Date('2026-12-03T01:00:00Z'), start)).toBe('claimed');
    expect(stateOf(2, 2, new Date('2026-12-02T23:00:00Z'), start)).toBe('claimable');
  });

  it('is claimed forever for a quest with no period', () => {
    expect(stateOf(1, 1, new Date('2020-01-01T00:00:00Z'), null)).toBe('claimed');
  });

  it('is open until the target is reached', () => {
    expect(stateOf(1, 2, null, start)).toBe('open');
    expect(stateOf(2, 2, null, start)).toBe('claimable');
  });
});
