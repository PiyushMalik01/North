/**
 * The learner's activity log - the small piece of state that lets the app stop
 * inventing numbers.
 *
 * The dashboard used to show a hardcoded "7-day streak" and a bar chart of made
 * up values. Nothing recorded *when* anything happened, so nothing could be
 * true. This records one row per calendar day, and every streak, weekly total
 * and activity chart in the product is derived from it.
 */

import { dayKey as ruleDayKey, playDay } from '@/lib/play/rules';

export interface DayActivity {
  /** XP earned that day. */
  xp: number;
  /** Lessons / materials ticked off. */
  materials: number;
  /** Assessments passed. */
  proves: number;
  /** Quests claimed. */
  quests: number;
  /** Minutes of study, from the length of the materials completed. */
  minutes: number;
}

export type ActivityLog = Record<string, DayActivity>;

/**
 * One thing the learner did, kept so halo's trail and the inbox can describe
 * real history instead of a hardcoded list of achievements nobody earned.
 */
export interface ActivityEvent {
  id: string;
  kind: 'material' | 'course' | 'prove' | 'quest' | 'node' | 'xp';
  /** Already written for display, e.g. "Passed JavaScript Core". */
  text: string;
  xp: number;
  /** Epoch milliseconds. */
  at: number;
}

/** "just now" / "3h ago" / "2d ago". Coarse on purpose - precision helps nobody here. */
export function relativeTime(at: number, now = Date.now()): string {
  const secs = Math.max(0, Math.round((now - at) / 1000));
  if (secs < 60) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  return `${weeks}w ago`;
}

export const EMPTY_DAY: DayActivity = { xp: 0, materials: 0, proves: 0, quests: 0, minutes: 0 };

/**
 * `YYYY-MM-DD` of the IST day of `date` (the one day rule, `playDay`), whatever
 * the browser's zone. Only a fallback: the server's `today` wins once it has arrived.
 */
export function dayKey(date: Date = new Date()): string {
  return ruleDayKey(playDay(date));
}

/** Calendar arithmetic on a key, in UTC so the browser's zone can never shift it. */
export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Sunday, the weekday of the calendar date in the key. */
export function weekdayOf(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** The last `count` day keys, oldest first, ending today. */
export function lastDays(count: number, today = dayKey()): string[] {
  return Array.from({ length: count }, (_, i) => shiftDay(today, i - (count - 1)));
}

export function dayOf(log: ActivityLog, key: string): DayActivity {
  return log[key] ?? EMPTY_DAY;
}

export function isActive(day: DayActivity): boolean {
  return day.xp > 0 || day.materials > 0 || day.proves > 0 || day.quests > 0;
}

/** The longest run of active days anywhere in the log. A frozen day keeps the run going and adds nothing. */
export function longestStreak(log: ActivityLog, frozen: string[] = []): number {
  const held = new Set(frozen);
  const keys = Object.keys(log)
    .filter((k) => isActive(log[k]))
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of keys) {
    let next: string | null = prev ? shiftDay(prev, 1) : null;
    while (next && next !== key && held.has(next)) next = shiftDay(next, 1);
    run = prev && next === key ? run + 1 : 1;
    best = Math.max(best, run);
    prev = key;
  }
  return best;
}

/** Sum a set of days. */
export function total(log: ActivityLog, keys: string[]): DayActivity {
  return keys.reduce<DayActivity>((acc, key) => {
    const d = dayOf(log, key);
    return {
      xp: acc.xp + d.xp,
      materials: acc.materials + d.materials,
      proves: acc.proves + d.proves,
      quests: acc.quests + d.quests,
      minutes: acc.minutes + d.minutes,
    };
  }, EMPTY_DAY);
}

/** Number of active days in a set. */
export function activeCount(log: ActivityLog, keys: string[]): number {
  return keys.filter((k) => isActive(dayOf(log, k))).length;
}
