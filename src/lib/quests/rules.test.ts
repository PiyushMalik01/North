import { describe, it, expect } from 'vitest';
import {
  countDistinct,
  eventKey,
  normalizeProofUrl,
  parseRule,
  periodKey,
  periodWindow,
} from './rules';

const IST = 'Asia/Kolkata';

describe('period keys', () => {
  it('uses the college day, not the UTC day', () => {
    // 20:00 UTC on 10 Nov is 01:30 on 11 Nov in India.
    expect(periodKey('DAILY', new Date('2026-11-10T20:00:00Z'), IST)).toBe('d:2026-11-11');
    expect(periodKey('DAILY', new Date('2026-11-10T10:00:00Z'), IST)).toBe('d:2026-11-10');
  });

  it('uses ISO weeks, including across a year boundary', () => {
    expect(periodKey('WEEKLY', new Date('2026-11-10T06:00:00Z'), IST)).toBe('w:2026-W46');
    expect(periodKey('WEEKLY', new Date('2027-01-01T06:00:00Z'), IST)).toBe('w:2026-W53');
  });

  it('collapses ONCE to a single key', () => {
    expect(periodKey('ONCE')).toBe('once');
  });
});

describe('period windows', () => {
  it('runs a day from local midnight to local midnight', () => {
    const { start, end } = periodWindow('DAILY', new Date('2026-11-10T10:00:00Z'), IST);
    expect(start.toISOString()).toBe('2026-11-09T18:30:00.000Z');
    expect(end.toISOString()).toBe('2026-11-10T18:30:00.000Z');
  });

  it('runs a week from Monday', () => {
    // 10 Nov 2026 is a Tuesday.
    const { start, end } = periodWindow('WEEKLY', new Date('2026-11-10T10:00:00Z'), IST);
    expect(start.toISOString()).toBe('2026-11-08T18:30:00.000Z');
    expect(end.getTime() - start.getTime()).toBe(7 * 86_400_000);
  });
});

describe('auto rules', () => {
  it('accepts only server-recorded actions with a sane count', () => {
    expect(parseRule({ action: 'material.completed', count: 1 })).toEqual({
      action: 'material.completed',
      count: 1,
    });
    expect(parseRule({ action: 'clicked.checkbox', count: 1 })).toBeNull();
    expect(parseRule({ action: 'material.completed', count: 0 })).toBeNull();
    expect(parseRule(null)).toBeNull();
  });

  it('counts the same lesson once however often it is re-ticked', () => {
    const rows = [
      { action: 'material.completed', details: { materialId: 'm1' } },
      { action: 'material.uncompleted', details: { materialId: 'm1' } },
      { action: 'material.completed', details: { materialId: 'm1' } },
      { action: 'material.completed', details: { materialId: 'm2' } },
      { action: 'course.completed', details: { courseId: 'c1' } },
    ];
    expect(countDistinct(rows, 'material.completed')).toBe(2);
    expect(countDistinct(rows, 'course.completed')).toBe(1);
  });

  it('ignores events with no identifiable target', () => {
    expect(eventKey('material.completed', {})).toBeNull();
    expect(
      countDistinct([{ action: 'material.completed', details: null }], 'material.completed')
    ).toBe(0);
  });
});

describe('proof links', () => {
  it('treats cosmetic variations of one link as the same proof', () => {
    const a = normalizeProofUrl('https://www.GitHub.com/user/repo/pull/12/');
    const b = normalizeProofUrl('https://github.com/user/repo/pull/12?tab=files#diff');
    expect(a).toBe(b);
  });

  it('keeps genuinely different work apart', () => {
    expect(normalizeProofUrl('https://github.com/u/r/pull/12')).not.toBe(
      normalizeProofUrl('https://github.com/u/r/pull/13')
    );
  });
});
