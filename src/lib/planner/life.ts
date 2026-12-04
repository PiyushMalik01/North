/**
 * The life planner, as a pure function: week, month, half-year and year
 * checkpoints from today to graduation.
 *
 * Checkpoints derived from the plan are computed here on every read and never
 * stored, so they cannot drift from the plan. Only checkpoints the learner
 * writes are stored (`LifeCheckpoint`) and are slotted in by period.
 */
import type { Plan } from '@/lib/recommend/plan';
import { addDays, dayString, weekdayIndex } from './schedule';

export type Horizon = 'WEEK' | 'MONTH' | 'HALF_YEAR' | 'YEAR';

/** A degree is assumed to run four years, from July to June. */
export const DEGREE_YEARS = 4;
const ACADEMIC_START_MONTH = 6; // July, zero-based

export interface LifeItem {
  id: string;
  label: string;
  /** Derived from the plan or a suggestion, or written by the learner. */
  source: 'plan' | 'suggested' | 'mine';
  done: boolean;
  href?: string;
}

export interface LifePeriod {
  horizon: Horizon;
  /** `YYYY-MM-DD`, the first day of the period. */
  start: string;
  /** `YYYY-MM-DD`, the last day of the period. */
  end: string;
  label: string;
  items: LifeItem[];
}

export interface UserCheckpoint {
  id: string;
  horizon: Horizon;
  periodStart: string;
  title: string;
  done: boolean;
}

export interface WeekStudy {
  nodeId: string;
  name: string;
  slug: string;
  planned: number;
  done: number;
}

export interface LifeInput {
  plan: Plan;
  /** The IST day, UTC midnight. */
  today: Date;
  /** Year of study, 1 to `DEGREE_YEARS`; null when the learner has not said. */
  yearOfStudy: number | null;
  week: readonly WeekStudy[];
  checkpoints: readonly UserCheckpoint[];
}

export interface LifePlan {
  graduation: string;
  /** True when the year of study was not set and year 1 was assumed. */
  assumedYear: boolean;
  /** The month the plan is expected to be finished, or null when nothing is left. */
  planEnds: string | null;
  periods: LifePeriod[];
}

const utc = (y: number, m: number, d = 1) => new Date(Date.UTC(y, m, d));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/** The first day of the period that contains `day`. */
export function periodStart(horizon: Horizon, day: Date): Date {
  const y = day.getUTCFullYear();
  const m = day.getUTCMonth();
  switch (horizon) {
    case 'WEEK':
      return addDays(utc(y, m, day.getUTCDate()), -weekdayIndex(day));
    case 'MONTH':
      return utc(y, m);
    case 'HALF_YEAR':
      return utc(y, m < 6 ? 0 : 6);
    case 'YEAR':
      return utc(m >= ACADEMIC_START_MONTH ? y : y - 1, ACADEMIC_START_MONTH);
  }
}

export function periodEnd(horizon: Horizon, start: Date): Date {
  const y = start.getUTCFullYear();
  const m = start.getUTCMonth();
  switch (horizon) {
    case 'WEEK':
      return addDays(start, 6);
    case 'MONTH':
      return addDays(utc(y, m + 1), -1);
    case 'HALF_YEAR':
      return addDays(utc(y, m + 6), -1);
    case 'YEAR':
      return addDays(utc(y + 1, m), -1);
  }
}

/** Suggested milestones per year of study. Labelled as suggestions on screen. */
const YEAR_SUGGESTIONS: Record<number, string[]> = {
  1: [
    'Finish the foundation skills in your plan',
    'Join a community in huddle and answer one question',
  ],
  2: ['Ship one project you can show someone', 'Pass three skill tests'],
  3: [
    'Apply for an internship or a sponsored challenge',
    'Switch on your public profile once it shows real work',
  ],
  4: [
    'Placement ready: resume, public profile and a mock OA',
    'Help a junior in huddle with something you have proven',
  ],
};

export function buildLifePlan(input: LifeInput): LifePlan {
  const { plan, today } = input;
  const assumedYear = input.yearOfStudy === null || input.yearOfStudy < 1;
  const year = Math.min(DEGREE_YEARS, assumedYear ? 1 : input.yearOfStudy!);
  const thisYear = periodStart('YEAR', today);
  const gradYearStart = utc(
    thisYear.getUTCFullYear() + (DEGREE_YEARS - year),
    ACADEMIC_START_MONTH
  );
  const graduation = periodEnd('YEAR', gradYearStart);

  const planEnds = plan.weeks > 0 ? addDays(today, plan.weeks * 7) : null;
  const nodes = (ids: readonly string[]) =>
    plan.buckets.filter((b) => ids.includes(b.id)).flatMap((b) => b.nodes);
  const testItem = (n: { nodeId: string; name: string; slug: string }): LifeItem => ({
    id: `plan:${n.nodeId}`,
    label: `Pass the ${n.name} test`,
    source: 'plan',
    done: false,
    href: `/skills/${n.slug}`,
  });

  const periods: LifePeriod[] = [];
  const add = (horizon: Horizon, start: Date, label: string, items: LifeItem[]) =>
    periods.push({
      horizon,
      start: dayString(start),
      end: dayString(periodEnd(horizon, start)),
      label,
      items,
    });

  add(
    'WEEK',
    periodStart('WEEK', today),
    'This week',
    input.week.map((w) => ({
      id: `week:${w.nodeId}`,
      label: `Study ${w.name} for ${formatMinutes(w.planned)}`,
      source: 'plan',
      done: w.planned > 0 && w.done >= w.planned,
      href: `/skills/${w.slug}`,
    }))
  );
  add('MONTH', periodStart('MONTH', today), monthLabel(today), nodes(['month1']).map(testItem));
  const half = periodStart('HALF_YEAR', today);
  add(
    'HALF_YEAR',
    half,
    `${monthLabel(half)} to ${monthLabel(periodEnd('HALF_YEAR', half))}`,
    nodes(['month3', 'month6']).map(testItem)
  );

  for (
    let start = thisYear, n = year;
    start <= gradYearStart;
    start = utc(start.getUTCFullYear() + 1, ACADEMIC_START_MONTH), n++
  ) {
    const end = periodEnd('YEAR', start);
    const items: LifeItem[] = (YEAR_SUGGESTIONS[n] ?? []).map((label, i) => ({
      id: `suggest:${n}:${i}`,
      label,
      source: 'suggested',
      done: false,
    }));
    if (planEnds && planEnds >= start && planEnds <= end) {
      items.unshift({
        id: 'plan:end',
        label: `Finish your whole plan, around ${monthLabel(planEnds)}`,
        source: 'plan',
        done: false,
        href: '/trace',
      });
    }
    if (dayString(start) === dayString(gradYearStart)) {
      items.push({
        id: 'graduation',
        label: `Graduate, ${monthLabel(graduation)}`,
        source: 'suggested',
        done: false,
      });
    }
    add(
      'YEAR',
      start,
      `Year ${n} · ${start.getUTCFullYear()}-${String((start.getUTCFullYear() + 1) % 100).padStart(2, '0')}`,
      items
    );
  }

  for (const c of input.checkpoints) {
    const period = periods.find((p) => p.horizon === c.horizon && p.start === c.periodStart);
    if (period) period.items.push({ id: c.id, label: c.title, source: 'mine', done: c.done });
  }

  return {
    graduation: dayString(graduation),
    assumedYear,
    planEnds: planEnds ? dayString(planEnds) : null,
    periods,
  };
}

export function formatMinutes(m: number): string {
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}
