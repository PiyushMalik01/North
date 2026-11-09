/**
 * Timetable and deadline helpers. Pure, shared by server and client.
 *
 * Class times are stored as minutes after midnight in the college's local time,
 * so a 09:00 lecture stays 09:00 regardless of the server's timezone.
 */

export const WEEKDAYS = [
  { value: 1, short: 'Mon', long: 'Monday' },
  { value: 2, short: 'Tue', long: 'Tuesday' },
  { value: 3, short: 'Wed', long: 'Wednesday' },
  { value: 4, short: 'Thu', long: 'Thursday' },
  { value: 5, short: 'Fri', long: 'Friday' },
  { value: 6, short: 'Sat', long: 'Saturday' },
  { value: 7, short: 'Sun', long: 'Sunday' },
] as const;

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "09:30" -> 570. Returns null for anything that is not a valid 24h time. */
export function parseHHMM(value: string): number | null {
  const m = HHMM.exec(value.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** 570 -> "09:30". */
export function formatHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** ISO weekday for a date: 1 = Monday ... 7 = Sunday. */
export function isoWeekday(date: Date): number {
  const d = date.getDay();
  return d === 0 ? 7 : d;
}

export function weekdayName(weekday: number, form: 'short' | 'long' = 'short'): string {
  const day = WEEKDAYS.find((d) => d.value === weekday);
  return day ? day[form] : '';
}

/** Whole calendar days from `now` until `due` (negative when overdue). */
export function daysUntil(due: Date, now: Date = new Date()): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(due) - startOfDay(now)) / 86_400_000);
}

/** "Today", "Tomorrow", "In 5 days", "2 days ago". */
export function relativeDue(due: Date, now: Date = new Date()): string {
  const days = daysUntil(due, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}
