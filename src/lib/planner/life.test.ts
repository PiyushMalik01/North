import { describe, expect, it } from 'vitest';
import { buildLifePlan, formatMinutes, periodEnd, periodStart } from './life';
import type { Plan } from '@/lib/recommend/plan';

const day = (s: string) => new Date(`${s}T00:00:00.000Z`);
const node = (id: string, finishWeek = 1) => ({
  nodeId: id,
  slug: id,
  name: id.toUpperCase(),
  hoursLeft: 2,
  finishWeek,
});
const plan = (weeks: number): Plan => ({
  buckets: [
    { id: 'month1', label: '1 month', hours: 4, nodes: [node('a'), node('b')] },
    { id: 'month3', label: '3 months', hours: 2, nodes: [node('c', 9)] },
    { id: 'month6', label: '6 months', hours: 2, nodes: [node('d', 20)] },
    { id: 'later', label: 'Later', hours: 0, nodes: [] },
  ],
  totalHours: 8,
  weeks,
  weeklyHours: 6,
  assumedHours: false,
});

describe('periods', () => {
  it('finds the start and end of each horizon', () => {
    const wed = day('2026-12-09');
    expect(periodStart('WEEK', wed).toISOString().slice(0, 10)).toBe('2026-12-07');
    expect(periodStart('MONTH', wed).toISOString().slice(0, 10)).toBe('2026-12-01');
    expect(periodStart('HALF_YEAR', wed).toISOString().slice(0, 10)).toBe('2026-07-01');
    expect(periodStart('YEAR', wed).toISOString().slice(0, 10)).toBe('2026-07-01');
    expect(periodStart('YEAR', day('2027-03-01')).toISOString().slice(0, 10)).toBe('2026-07-01');
    expect(periodEnd('MONTH', day('2027-02-01')).toISOString().slice(0, 10)).toBe('2027-02-28');
    expect(periodEnd('YEAR', day('2026-07-01')).toISOString().slice(0, 10)).toBe('2027-06-30');
  });
});

describe('buildLifePlan', () => {
  const base = { plan: plan(26), today: day('2026-12-09'), week: [], checkpoints: [] };

  it('runs from this academic year to graduation by year of study', () => {
    const life = buildLifePlan({ ...base, yearOfStudy: 3 });
    const years = life.periods.filter((p) => p.horizon === 'YEAR');
    expect(years.map((y) => y.label)).toEqual(['Year 3 · 2026-27', 'Year 4 · 2027-28']);
    expect(life.graduation).toBe('2028-06-30');
    expect(life.assumedYear).toBe(false);
    expect(years.at(-1)!.items.at(-1)!.label).toMatch(/Graduate/);
  });

  it('assumes year 1 when the year is not set, and says so', () => {
    const life = buildLifePlan({ ...base, yearOfStudy: null });
    expect(life.assumedYear).toBe(true);
    expect(life.periods.filter((p) => p.horizon === 'YEAR')).toHaveLength(4);
  });

  it('turns plan buckets into month and half-year checkpoints, and places the plan end', () => {
    const life = buildLifePlan({ ...base, yearOfStudy: 2 });
    const month = life.periods.find((p) => p.horizon === 'MONTH')!;
    expect(month.items.map((i) => i.label)).toEqual(['Pass the A test', 'Pass the B test']);
    const half = life.periods.find((p) => p.horizon === 'HALF_YEAR')!;
    expect(half.items.map((i) => i.id)).toEqual(['plan:c', 'plan:d']);
    expect(life.planEnds).toBe('2027-06-09');
    const year = life.periods.find((p) => p.horizon === 'YEAR' && p.start === '2026-07-01')!;
    expect(year.items[0].id).toBe('plan:end');
  });

  it('marks a week item done once its minutes are studied, and slots the learner own checkpoints', () => {
    const life = buildLifePlan({
      ...base,
      yearOfStudy: 4,
      week: [
        { nodeId: 'a', name: 'A', slug: 'a', planned: 90, done: 90 },
        { nodeId: 'b', name: 'B', slug: 'b', planned: 60, done: 15 },
      ],
      checkpoints: [
        {
          id: 'c1',
          horizon: 'MONTH',
          periodStart: '2026-12-01',
          title: 'Mid-sem exams',
          done: true,
        },
        {
          id: 'c2',
          horizon: 'MONTH',
          periodStart: '2025-01-01',
          title: 'Out of range',
          done: false,
        },
      ],
    });
    const week = life.periods.find((p) => p.horizon === 'WEEK')!;
    expect(week.items.map((i) => i.done)).toEqual([true, false]);
    const month = life.periods.find((p) => p.horizon === 'MONTH')!;
    expect(month.items.at(-1)).toMatchObject({ id: 'c1', source: 'mine', done: true });
    expect(JSON.stringify(life)).not.toContain('Out of range');
  });

  it('has no plan end when nothing is left', () => {
    expect(buildLifePlan({ ...base, plan: plan(0), yearOfStudy: 1 }).planEnds).toBeNull();
  });
});

describe('formatMinutes', () => {
  it('reads naturally', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(135)).toBe('2 h 15 min');
  });
});
