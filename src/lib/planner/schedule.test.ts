import { describe, expect, it } from 'vitest';
import {
  buildSchedule,
  lighterBudget,
  spreadWeekly,
  weekdayIndex,
  type PlanItem,
} from './schedule';

// 2026-12-07 is a Monday.
const MONDAY = new Date('2026-12-07T00:00:00.000Z');
const item = (id: string, minutesLeft: number): PlanItem => ({
  nodeId: id,
  slug: id,
  name: id,
  minutesLeft,
});
const flat = (m: number) => Array(7).fill(m);

describe('weekdayIndex', () => {
  it('counts from Monday', () => {
    expect(weekdayIndex(MONDAY)).toBe(0);
    expect(weekdayIndex(new Date('2026-12-13T00:00:00.000Z'))).toBe(6);
  });
});

describe('spreadWeekly', () => {
  it('spreads whole quarter hours and gives the rest to the weekend first', () => {
    const week = spreadWeekly(6);
    expect(week.reduce((a, b) => a + b, 0)).toBe(360);
    expect(week.every((m) => m % 15 === 0)).toBe(true);
    expect(week[5]).toBeGreaterThanOrEqual(week[0]);
  });

  it('clamps nonsense', () => {
    expect(spreadWeekly(-3)).toEqual(flat(0));
    expect(Math.max(...spreadWeekly(500))).toBeLessThanOrEqual(600);
  });
});

describe('buildSchedule', () => {
  it('lays the plan on the calendar in order, capped per block', () => {
    const blocks = buildSchedule({
      items: [item('a', 120), item('b', 60)],
      weekMinutes: flat(60),
      start: MONDAY,
      days: 4,
    });
    expect(blocks.map((b) => [b.day, b.nodeId, b.minutes])).toEqual([
      ['2026-12-07', 'a', 60],
      ['2026-12-08', 'a', 60],
      ['2026-12-09', 'b', 60],
    ]);
  });

  it('mixes skills when the day has room and never repeats a skill in one day', () => {
    const blocks = buildSchedule({
      items: [item('a', 300), item('b', 300)],
      weekMinutes: flat(150),
      start: MONDAY,
      days: 1,
    });
    expect(blocks).toEqual([
      { day: '2026-12-07', nodeId: 'a', minutes: 90, order: 0, lighter: false },
      { day: '2026-12-07', nodeId: 'b', minutes: 60, order: 1, lighter: false },
    ]);
  });

  it('keeps rest days empty', () => {
    const week = [60, 0, 60, 0, 60, 0, 0];
    const days = buildSchedule({
      items: [item('a', 600)],
      weekMinutes: week,
      start: MONDAY,
      days: 7,
    }).map((b) => b.day);
    expect(days).toEqual(['2026-12-07', '2026-12-09', '2026-12-11']);
  });

  it('runs a lighter first day after a miss', () => {
    const [first, second] = buildSchedule({
      items: [item('a', 600)],
      weekMinutes: flat(60),
      start: MONDAY,
      days: 2,
      lighterFirstDay: true,
    });
    expect(first).toMatchObject({ minutes: lighterBudget(60), lighter: true });
    expect(lighterBudget(60)).toBe(30);
    expect(second).toMatchObject({ minutes: 60, lighter: false });
  });

  it('takes what was already done today out of today', () => {
    const blocks = buildSchedule({
      items: [item('a', 600), item('b', 600)],
      weekMinutes: flat(90),
      start: MONDAY,
      days: 1,
      usedFirstDay: 45,
      doneFirstDay: new Set(['a']),
    });
    expect(blocks).toEqual([
      { day: '2026-12-07', nodeId: 'b', minutes: 45, order: 0, lighter: false },
    ]);
  });

  it('rounds a small remainder up to one block and stops when the plan is done', () => {
    const blocks = buildSchedule({
      items: [item('a', 5)],
      weekMinutes: flat(60),
      start: MONDAY,
      days: 3,
    });
    expect(blocks).toHaveLength(1);
    expect(blocks[0].minutes).toBe(15);
  });

  it('returns nothing for an empty plan or no time', () => {
    expect(buildSchedule({ items: [], weekMinutes: flat(60), start: MONDAY })).toEqual([]);
    expect(buildSchedule({ items: [item('a', 60)], weekMinutes: flat(0), start: MONDAY })).toEqual(
      []
    );
  });
});
