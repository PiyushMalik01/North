'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CalendarDays, ClipboardList, GraduationCap } from 'lucide-react';
import { formatGpa } from '@/lib/academics/grades';
import { useAcademics, useSemesterView } from '@/lib/academics/hooks';
import { daysUntil, formatHHMM, isoWeekday, relativeDue } from '@/lib/academics/time';
import { TASK_KIND_LABEL, type AcademicsSnapshot } from '@/lib/academics/types';
import { cn } from '@/lib/utils';

/**
 * The academic half of the dashboard: today's classes, what is due next, and
 * the grades so far. It sits under "Your next move" so a student sees their
 * coursework and their own learning on one screen. All of it comes from
 * /api/academics; the figures match the Chart zone exactly.
 */
export function AcademicsBand() {
  const reduce = useReducedMotion();
  const { data, isPending, isError } = useAcademics();

  // A failed load should not take the rest of the dashboard down with it.
  if (isError) return null;

  return (
    <motion.section
      aria-labelledby="dash-semester"
      initial={reduce ? false : { y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay: 0.08, ease: [0.21, 0.6, 0.35, 1] }}
      className="mt-3.5 rounded-[24px] bg-[var(--panel)] p-5 ring-1 ring-[var(--line)]"
    >
      {isPending ? (
        <div
          aria-busy="true"
          className="h-[148px] animate-pulse rounded-[18px] bg-[var(--panel-2)] motion-reduce:animate-none"
        >
          <span className="sr-only">Loading your semester</span>
        </div>
      ) : data.semesters.length === 0 ? (
        <SetUp />
      ) : (
        <Semester data={data} />
      )}
    </motion.section>
  );
}

function SetUp() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--c-green)] text-[var(--ink)]">
          <GraduationCap size={19} strokeWidth={1.9} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="dash-semester" className="text-[15px] font-bold text-[var(--ink)]">
            Bring your coursework in
          </h2>
          <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            Add your semester and subjects, and today&apos;s classes, deadlines and CGPA show up
            here.
          </p>
        </div>
      </div>
      <Link
        href="/chart"
        className="flex h-11 items-center gap-2 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
      >
        Set up semester
        <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden />
      </Link>
    </div>
  );
}

function Semester({ data }: { data: AcademicsSnapshot }) {
  const { current, currentSubjects, sgpa, cgpa } = useSemesterView(data);
  // Read once per mount so render stays pure; the band does not need to tick.
  const [now] = useState(() => new Date());
  const today = isoWeekday(now);
  const nowMinute = now.getHours() * 60 + now.getMinutes();

  const subjectById = new Map(currentSubjects.map((s) => [s.id, s]));
  const codeById = new Map(data.subjects.map((s) => [s.id, s.code]));
  const classes = data.slots
    .filter((s) => s.weekday === today && subjectById.has(s.subjectId))
    .sort((a, b) => a.startMinute - b.startMinute);
  const next = data.tasks
    .filter((t) => !t.doneAt && new Date(t.dueAt).getTime() >= now.getTime())
    .slice(0, 2);
  const overdue = data.tasks.filter(
    (t) => !t.doneAt && new Date(t.dueAt).getTime() < now.getTime()
  ).length;

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="dash-semester"
          className="text-[17px] font-bold tracking-[-0.01em] text-[var(--ink)]"
        >
          Your semester
          {current ? <span className="text-[var(--ink-2)]"> · Sem {current.number}</span> : null}
        </h2>
        <Link
          href="/chart"
          className="flex items-center gap-1 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
        >
          Open chart
          <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-[1.15fr_1.15fr_0.9fr]">
        {/* today */}
        <div className="rounded-[18px] bg-[var(--panel-2)] p-4">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink)]">
            <CalendarDays size={14} strokeWidth={2.1} aria-hidden />
            Today
          </p>
          {classes.length === 0 ? (
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
              No classes on the timetable.
            </p>
          ) : (
            <ul className="mt-2.5 flex flex-col gap-2">
              {classes.slice(0, 3).map((c) => {
                const live = nowMinute >= c.startMinute && nowMinute < c.endMinute;
                const past = nowMinute >= c.endMinute;
                return (
                  <li
                    key={c.id}
                    className={cn(
                      'flex items-baseline justify-between gap-3',
                      past && 'opacity-55'
                    )}
                  >
                    <span className="min-w-0 truncate text-[13px] font-bold text-[var(--ink)]">
                      {subjectById.get(c.subjectId)?.name}
                    </span>
                    <span className="shrink-0 text-[11.5px] font-semibold tabular-nums text-[var(--ink-2)]">
                      {live ? (
                        <span className="rounded-full bg-[var(--c-mint)] px-2 py-0.5 font-bold text-[var(--ink)]">
                          now
                        </span>
                      ) : (
                        formatHHMM(c.startMinute)
                      )}
                    </span>
                  </li>
                );
              })}
              {classes.length > 3 && (
                <li className="text-[11.5px] font-semibold text-[var(--ink-2)]">
                  +{classes.length - 3} more
                </li>
              )}
            </ul>
          )}
        </div>

        {/* next up */}
        <div className="rounded-[18px] bg-[var(--panel-2)] p-4">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink)]">
            <ClipboardList size={14} strokeWidth={2.1} aria-hidden />
            Due next
            {overdue > 0 && (
              <Link
                href="/chart/deadlines"
                className="ml-auto rounded-full bg-[var(--danger-wash)] px-2 py-0.5 text-[11px] font-bold text-[var(--danger)]"
              >
                {overdue} overdue
              </Link>
            )}
          </p>
          {next.length === 0 ? (
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
              Nothing due. Add exams as they are announced.
            </p>
          ) : (
            <ul className="mt-2.5 flex flex-col gap-2">
              {next.map((t) => {
                const due = new Date(t.dueAt);
                const urgent = daysUntil(due, now) <= 2;
                return (
                  <li key={t.id} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-[13px] font-bold text-[var(--ink)]">
                      {t.title}
                      <span className="ml-1.5 text-[11px] font-semibold text-[var(--ink-2)]">
                        {t.subjectId ? codeById.get(t.subjectId) : TASK_KIND_LABEL[t.kind]}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold',
                        urgent
                          ? 'bg-[var(--danger-wash)] text-[var(--danger)]'
                          : 'text-[var(--ink-2)]'
                      )}
                    >
                      {relativeDue(due, now)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* grades */}
        <div className="flex flex-col justify-between rounded-[18px] bg-[var(--c-green)]/35 p-4">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--ink)]">
            <GraduationCap size={14} strokeWidth={2.1} aria-hidden />
            Grades
          </p>
          <dl className="mt-2 flex items-end gap-5">
            <div>
              <dt className="text-[11px] font-bold text-[var(--ink-2)]">CGPA</dt>
              <dd className="text-[26px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
                {formatGpa(cgpa.gpa)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold text-[var(--ink-2)]">This sem</dt>
              <dd className="text-[15px] font-bold leading-tight tabular-nums text-[var(--ink)]">
                {sgpa.gpa === null ? 'ongoing' : formatGpa(sgpa.gpa)}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-[11.5px] font-semibold text-[var(--ink-2)]">
            {cgpa.earnedCredits} credits earned
          </p>
        </div>
      </div>
    </>
  );
}
