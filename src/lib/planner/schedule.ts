/**
 * The study timetable, as a pure function.
 *
 * Input: the learner's plan in the order they would take it, how many minutes
 * they can study on each weekday, and the day to start from. Output: study
 * blocks per day for the next two weeks. The plan (Section 4) decides the
 * order; this only lays it on the calendar.
 */

/** Days the timetable looks ahead, today included. */
export const HORIZON_DAYS = 14;
/** Blocks are whole quarter hours. */
export const STEP = 15;
/** No single skill gets more than this in one day, so a day mixes when it can. */
export const MAX_BLOCK = 90;
export const MAX_BLOCKS_PER_DAY = 3;
/** The day after a missed day runs at this share of its usual minutes. */
export const LIGHTER_SHARE = 0.6;
/** Upper bound for one weekday, matching the CHECK in the migration. */
export const MAX_DAY_MINUTES = 600;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export interface PlanItem {
  nodeId: string;
  slug: string;
  name: string;
  /** Minutes still to study for this skill. */
  minutesLeft: number;
}

export interface Block {
  /** `YYYY-MM-DD` of the IST day. */
  day: string;
  nodeId: string;
  minutes: number;
  order: number;
  lighter: boolean;
}

export interface ScheduleInput {
  items: readonly PlanItem[];
  /** Minutes per weekday, Monday first. */
  weekMinutes: readonly number[];
  /** The first day, as a UTC-midnight Date for the IST day (see `playDay`). */
  start: Date;
  days?: number;
  /** The first day is a lighter day after a miss. */
  lighterFirstDay?: boolean;
  /** Minutes already studied (done) on the first day; they come out of its budget. */
  usedFirstDay?: number;
  /** Skills already studied on the first day; each skill appears at most once a day. */
  doneFirstDay?: ReadonlySet<string>;
}

const DAY_MS = 86_400_000;

export const dayString = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * DAY_MS);
}

/** Monday-first index (0 to 6) of a UTC-midnight day. */
export const weekdayIndex = (d: Date) => (d.getUTCDay() + 6) % 7;

const floorStep = (m: number) => Math.floor(m / STEP) * STEP;
const ceilStep = (m: number) => Math.ceil(m / STEP) * STEP;

/** A lighter day's budget: the share, rounded down to a whole step. */
export const lighterBudget = (minutes: number) => floorStep(minutes * LIGHTER_SHARE);

/**
 * Weekday minutes from a weekly total of hours, for a learner who has only
 * said how many hours a week they have. Spread evenly in whole steps; what
 * does not divide goes to the weekend first.
 */
export function spreadWeekly(hours: number): number[] {
  const total = floorStep(Math.max(0, Math.min(hours, 80)) * 60);
  const base = Math.min(MAX_DAY_MINUTES, floorStep(total / 7));
  const out = Array<number>(7).fill(base);
  let rest = total - base * 7;
  for (const i of [5, 6, 0, 1, 2, 3, 4]) {
    if (rest < STEP) break;
    if (out[i] + STEP > MAX_DAY_MINUTES) continue;
    out[i] += STEP;
    rest -= STEP;
  }
  return out;
}

export function buildSchedule(input: ScheduleInput): Block[] {
  const days = input.days ?? HORIZON_DAYS;
  const left = input.items.map((i) => ({
    id: i.nodeId,
    left: ceilStep(Math.max(STEP, i.minutesLeft)),
  }));
  const blocks: Block[] = [];

  for (let d = 0; d < days; d++) {
    const date = addDays(input.start, d);
    const usual = Math.max(
      0,
      Math.min(MAX_DAY_MINUTES, input.weekMinutes[weekdayIndex(date)] ?? 0)
    );
    const lighter = d === 0 && Boolean(input.lighterFirstDay);
    let budget = lighter ? lighterBudget(usual) : floorStep(usual);
    if (d === 0) budget = floorStep(Math.max(0, budget - (input.usedFirstDay ?? 0)));
    const taken = d === 0 ? new Set(input.doneFirstDay ?? []) : new Set<string>();
    let order = 0;

    for (const item of left) {
      if (budget < STEP || order >= MAX_BLOCKS_PER_DAY) break;
      if (item.left <= 0 || taken.has(item.id)) continue;
      const minutes = Math.min(MAX_BLOCK, budget, item.left);
      blocks.push({ day: dayString(date), nodeId: item.id, minutes, order, lighter });
      item.left -= minutes;
      budget -= minutes;
      taken.add(item.id);
      order += 1;
    }
  }
  return blocks;
}
