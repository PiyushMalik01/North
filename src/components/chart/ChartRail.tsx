'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ClipboardList } from 'lucide-react';
import { formatHHMM, isoWeekday, relativeDue, weekdayName } from '@/lib/academics/time';
import type { AcademicsSnapshot, SemesterDTO } from '@/lib/academics/types';

/** Today's classes and the next three deadlines: the two things checked between lectures. */
export function ChartRail({
  data,
  semester,
}: {
  data: AcademicsSnapshot;
  semester: SemesterDTO | null;
}) {
  const today = isoWeekday(new Date());
  const subjects = new Map(
    data.subjects.filter((s) => !semester || s.semesterId === semester.id).map((s) => [s.id, s])
  );
  const classes = data.slots
    .filter((s) => s.weekday === today && subjects.has(s.subjectId))
    .sort((a, b) => a.startMinute - b.startMinute);
  // Read once per mount: the rail does not need to tick, and render must stay pure.
  const [now] = useState(() => Date.now());
  const next = data.tasks
    .filter((t) => !t.doneAt && new Date(t.dueAt).getTime() >= now)
    .slice(0, 3);

  return (
    <>
      <section aria-labelledby="rail-today" className="rounded-[24px] bg-[var(--panel-2)] p-[18px]">
        <h2
          id="rail-today"
          className="flex items-center gap-2 text-[14px] font-bold text-[var(--ink)]"
        >
          <CalendarDays size={15} strokeWidth={2.1} aria-hidden />
          {weekdayName(today, 'long')}
        </h2>
        {classes.length === 0 ? (
          <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            No classes on the timetable today. A clear day is a good day to clear a course.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2.5">
            {classes.map((c) => (
              <li key={c.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[13px] font-bold text-[var(--ink)]">
                  {subjects.get(c.subjectId)?.name}
                </span>
                <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[var(--ink-2)]">
                  {formatHHMM(c.startMinute)}
                  {c.room ? ` · ${c.room}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="rail-next"
        className="rounded-[24px] bg-[var(--panel)] p-[18px] ring-1 ring-[var(--line)]"
      >
        <h2
          id="rail-next"
          className="flex items-center gap-2 text-[14px] font-bold text-[var(--ink)]"
        >
          <ClipboardList size={15} strokeWidth={2.1} aria-hidden />
          Next up
        </h2>
        {next.length === 0 ? (
          <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            Nothing due.{' '}
            <Link
              href="/chart/deadlines"
              className="font-bold text-[var(--ink)] underline underline-offset-4"
            >
              Add an exam or assignment
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2.5">
            {next.map((t) => (
              <li key={t.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[13px] font-bold text-[var(--ink)]">
                  {t.title}
                </span>
                <span className="shrink-0 text-[12px] font-semibold text-[var(--ink-2)]">
                  {relativeDue(new Date(t.dueAt))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
