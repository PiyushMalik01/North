import { describe, expect, it } from 'vitest';
import { duoState } from '@/lib/friends/duo';

const set = (...d: string[]) => new Set(d);
// 2026-12-07 is a Monday, so 12-06 is a Sunday and 12-01..12-06 share a week with 11-30.
const days = (from: number, to: number, month = '12') =>
  Array.from({ length: to - from + 1 }, (_, i) => `2026-${month}-${String(from + i).padStart(2, '0')}`);

describe('duoState', () => {
  it('counts a day both played, including today', () => {
    const s = set(...days(1, 4));
    expect(duoState(s, s, '2026-12-01', '2026-12-04')).toMatchObject({ streak: 4, bothToday: true });
  });

  it('leaves today open when only one has played', () => {
    const r = duoState(set(...days(1, 4)), set(...days(1, 3)), '2026-12-01', '2026-12-04');
    expect(r).toMatchObject({ streak: 3, bothToday: false });
  });

  it('ends at a missed day', () => {
    const r = duoState(set('2026-12-04', '2026-12-02', '2026-12-01'), set('2026-12-04', '2026-12-02', '2026-12-01'), '2026-12-01', '2026-12-04');
    expect(r.streak).toBe(1);
  });

  it('bridges one missed day with a repair that adds nothing', () => {
    // Played 12-01..12-05 and 12-07, missed Sunday 12-06.
    const s = set(...days(1, 5), '2026-12-07');
    const r = duoState(s, s, '2026-11-30', '2026-12-07');
    expect(r).toMatchObject({ streak: 6, repairedDay: '2026-12-06', repairAvailable: true });
  });

  it('allows no second repair in the same week', () => {
    // Week 12-07 to 12-13: 9 and 11 are both missed.
    const earnedBefore = days(1, 6);
    const s = set(...earnedBefore, '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12', '2026-12-13');
    const r = duoState(s, s, '2026-12-01', '2026-12-13');
    expect(r.streak).toBe(3); // 13, 12 and 10 count; 11 is repaired; 9 breaks
    expect(r).toMatchObject({ repairedDay: '2026-12-11', repairAvailable: false });
  });

  it('does not repair when fewer than 5 of the 7 days before were played', () => {
    const s = set('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-07');
    expect(duoState(s, s, '2026-11-30', '2026-12-07')).toMatchObject({ streak: 1, repairedDay: null, repairAvailable: false });
  });

  it('never counts days before duoSince', () => {
    const s = set(...days(1, 7));
    expect(duoState(s, s, '2026-12-05', '2026-12-07').streak).toBe(3);
  });

  it('ends at two missed days in a row, even in different weeks', () => {
    // Sunday 12-06 and Monday 12-07 are both missed.
    const s = set(...days(1, 5), '2026-12-08');
    expect(duoState(s, s, '2026-11-30', '2026-12-08')).toMatchObject({ streak: 1, repairedDay: null });
  });

  it('bridges two missed days in different weeks when counted days separate them', () => {
    const s = set(...days(23, 30, '11'), ...days(1, 5), ...days(7, 13), '2026-12-15');
    const r = duoState(s, s, '2026-11-23', '2026-12-15');
    expect(r).toMatchObject({ streak: 1 + 7 + 5 + 8, repairedDay: '2026-12-14' });
  });

  it('counts across a month end', () => {
    const s = set('2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02');
    expect(duoState(s, s, '2026-11-01', '2026-12-02').streak).toBe(5);
  });

  it('offers a repair again in the next week', () => {
    // Fri 12-04 was repaired, so the repair is spent through Sunday 12-06 and back on Monday 12-07.
    const base = [...days(27, 30, '11'), ...days(1, 3), '2026-12-05', '2026-12-06'];
    const sat = set(...base);
    expect(duoState(sat, sat, '2026-11-01', '2026-12-06')).toMatchObject({ repairedDay: '2026-12-04', repairAvailable: false });
    const mon = set(...base, '2026-12-07');
    expect(duoState(mon, mon, '2026-11-01', '2026-12-07')).toMatchObject({ repairAvailable: true });
  });
});
