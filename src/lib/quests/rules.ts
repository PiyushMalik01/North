/**
 * Pure rules for proof-based XP. No database access, so every rule is
 * unit-tested and the service only applies what these decide.
 */

export type Period = 'DAILY' | 'WEEKLY' | 'ONCE';

/** College-local time: a "day" ends at local midnight, not UTC midnight. */
export const QUEST_TIMEZONE = process.env.APP_TIMEZONE?.trim() || 'Asia/Kolkata';

function localParts(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

/** ISO-8601 week number and week-year for a calendar date. */
function isoWeek(y: number, m: number, d: number): { year: number; week: number } {
  const date = new Date(Date.UTC(y, m - 1, d));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return { year: date.getUTCFullYear(), week };
}

/** The claim window a moment falls in: "d:2026-11-10", "w:2026-W46" or "once". */
export function periodKey(
  period: Period,
  now: Date = new Date(),
  timeZone = QUEST_TIMEZONE
): string {
  if (period === 'ONCE') return 'once';
  const { y, m, d } = localParts(now, timeZone);
  if (period === 'DAILY')
    return `d:${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const w = isoWeek(y, m, d);
  return `w:${w.year}-W${String(w.week).padStart(2, '0')}`;
}

/** Offset of `timeZone` from UTC at `at`, in minutes. */
function offsetMinutes(at: Date, timeZone: string): number {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** Local midnight of a local calendar date, as a UTC instant. */
function localMidnight(y: number, m: number, d: number, timeZone: string): Date {
  const guess = new Date(Date.UTC(y, m - 1, d));
  return new Date(guess.getTime() - offsetMinutes(guess, timeZone) * 60_000);
}

/** The [start, end) instants of the window `now` falls in. ONCE is all time. */
export function periodWindow(
  period: Period,
  now: Date = new Date(),
  timeZone = QUEST_TIMEZONE
): { start: Date; end: Date } {
  if (period === 'ONCE') return { start: new Date(0), end: new Date(8.64e15) };
  const { y, m, d } = localParts(now, timeZone);
  if (period === 'DAILY') {
    return { start: localMidnight(y, m, d, timeZone), end: localMidnight(y, m, d + 1, timeZone) };
  }
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7; // 1 = Monday
  return {
    start: localMidnight(y, m, d - (dow - 1), timeZone),
    end: localMidnight(y, m, d - (dow - 1) + 7, timeZone),
  };
}

/** The events an AUTO quest can count, all recorded by the server itself. */
export const COUNTABLE_ACTIONS = [
  'material.completed',
  'course.completed',
  'assessment.passed',
] as const;
export type CountableAction = (typeof COUNTABLE_ACTIONS)[number];

export interface AutoRule {
  action: CountableAction;
  count: number;
}

export function parseRule(rule: unknown): AutoRule | null {
  if (!rule || typeof rule !== 'object') return null;
  const { action, count } = rule as Record<string, unknown>;
  if (typeof action !== 'string' || !(COUNTABLE_ACTIONS as readonly string[]).includes(action))
    return null;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 100)
    return null;
  return { action: action as CountableAction, count };
}

/**
 * The key one event counts under, so repeats of the same thing count once.
 * Ticking, unticking and re-ticking one lesson is one lesson, not three.
 */
export function eventKey(action: string, details: unknown): string | null {
  const d = (details && typeof details === 'object' ? details : {}) as Record<string, unknown>;
  const id =
    action === 'material.completed'
      ? d.materialId
      : action === 'course.completed'
        ? d.courseId
        : action === 'assessment.passed'
          ? (d.challengeId ?? d.assessmentId)
          : null;
  return typeof id === 'string' && id ? id : null;
}

/** Distinct qualifying events in a list of ActivityLog rows. */
export function countDistinct(
  rows: readonly { action: string; details: unknown }[],
  action: CountableAction
): number {
  const seen = new Set<string>();
  for (const r of rows) {
    if (r.action !== action) continue;
    const key = eventKey(r.action, r.details);
    if (key) seen.add(key);
  }
  return seen.size;
}

/**
 * Normalise a proof link so the same work cannot be submitted twice by tweaking
 * the URL: lowercase host, no "www.", no query or fragment, no trailing slash.
 */
export function normalizeProofUrl(raw: string): string {
  const u = new URL(raw.trim());
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const path = u.pathname.replace(/\/+$/, '');
  return `${host}${path}`.toLowerCase();
}

/** Fixed bonus XP per achievement category. The reviewer approves; they never choose the amount. */
export const BONUS_XP = {
  PROJECT: 200,
  OPEN_SOURCE: 150,
  GSSOC: 300,
  HACKATHON: 400,
} as const;

export type BonusCategory = keyof typeof BONUS_XP;
