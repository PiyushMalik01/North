'use client';

import type { TimetableDay } from '@/lib/planner/timetable';
import { formatMinutes } from '@/lib/planner/life';
import { StudyBlock } from './StudyBlock';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dayLabel(day: string, today: string): string {
  const d = new Date(`${day}T00:00:00.000Z`);
  const diff = Math.round((d.getTime() - Date.parse(`${today}T00:00:00.000Z`)) / 86_400_000);
  const name =
    diff === 0
      ? 'Today'
      : diff === 1
        ? 'Tomorrow'
        : diff === -1
          ? 'Yesterday'
          : WEEKDAY[d.getUTCDay()];
  return `${name}, ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
}

/** One day: its label, total and blocks. */
export function DayColumn({
  day,
  today,
  canTick,
  busyKey,
  onTick,
}: {
  day: TimetableDay;
  today: string;
  canTick: boolean;
  busyKey: string | null;
  onTick: (nodeId: string, done: boolean) => void;
}) {
  const total = day.sessions.reduce((a, s) => a + s.minutes, 0);
  return (
    <section aria-label={dayLabel(day.day, today)}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-bold text-[var(--ink)]">{dayLabel(day.day, today)}</h3>
        <span className="text-[11.5px] font-semibold text-[var(--ink-3)]">
          {total > 0 ? formatMinutes(total) : 'rest'}
        </span>
      </div>
      {day.sessions.length > 0 && (
        <ul className="flex flex-col gap-2">
          {day.sessions.map((s) => (
            <StudyBlock
              key={s.id}
              session={s}
              canTick={canTick}
              busy={busyKey === `${day.day}:${s.nodeId}`}
              onTick={(done) => onTick(s.nodeId, done)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
