/**
 * The learner's activity log — the small piece of state that lets the app stop
 * inventing numbers.
 *
 * The dashboard used to show a hardcoded "7-day streak" and a bar chart of made
 * up values. Nothing recorded *when* anything happened, so nothing could be
 * true. This records one row per calendar day, and every streak, weekly total
 * and activity chart in the product is derived from it.
 */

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

/** Newest first, capped so the log cannot grow without bound. */
export const MAX_EVENTS = 60;

export function pushEvent(
  events: ActivityEvent[],
  event: Omit<ActivityEvent, 'id' | 'at'> & { at?: number },
): ActivityEvent[] {
  const at = event.at ?? Date.now();
  return [{ ...event, at, id: `${at}-${events.length}` }, ...events].slice(0, MAX_EVENTS);
}

/** "just now" / "3h ago" / "2d ago". Coarse on purpose — precision helps nobody here. */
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

/** `YYYY-MM-DD` in the learner's own timezone — a "day" is their local day. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return dayKey(dt);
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

/** Add one day's worth of activity to the log, without mutating it. */
export function record(log: ActivityLog, delta: Partial<DayActivity>, key = dayKey()): ActivityLog {
  const cur = dayOf(log, key);
  return {
    ...log,
    [key]: {
      xp: cur.xp + (delta.xp ?? 0),
      materials: cur.materials + (delta.materials ?? 0),
      proves: cur.proves + (delta.proves ?? 0),
      quests: cur.quests + (delta.quests ?? 0),
      minutes: cur.minutes + (delta.minutes ?? 0),
    },
  };
}

/**
 * Consecutive active days ending today.
 *
 * Yesterday still counts as alive: a streak only breaks once a whole day has
 * passed with nothing in it, so opening the app in the morning does not show
 * you a zero for a day you have not lived yet.
 */
export function streakFrom(log: ActivityLog, today = dayKey()): number {
  let cursor = today;
  if (!isActive(dayOf(log, cursor))) {
    cursor = shiftDay(today, -1);
    if (!isActive(dayOf(log, cursor))) return 0;
  }
  let streak = 0;
  while (isActive(dayOf(log, cursor))) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

/** The longest run of active days anywhere in the log. */
export function longestStreak(log: ActivityLog): number {
  const keys = Object.keys(log).filter((k) => isActive(log[k])).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of keys) {
    run = prev && shiftDay(prev, 1) === key ? run + 1 : 1;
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
