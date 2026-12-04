'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CalendarDays, ClipboardCheck, Download, FileText, GraduationCap } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { Explain } from '@/components/app/ui/Explain';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import {
  subjects,
  timetable,
  pyqs,
  mockExams,
  gradePoints,
  type Subject,
} from '@/data/platform/chart';

/**
 * chart - the academic side.
 *
 * Four real routes now, matching the four things a student actually keeps in
 * one place: what they are taking, when it happens, what came up last year, and
 * a way to rehearse. The GPA card explains its own arithmetic, because a number
 * out of ten with no method behind it is worth nothing.
 */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

function computeGPA(subjectList: Subject[]) {
  const graded = subjectList.filter((s) => s.grade !== undefined);
  const totalCredits = subjectList.reduce((sum, s) => sum + s.credits, 0);
  if (graded.length === 0) return { gpa: '-', totalCredits, gradedCredits: 0, gradedCount: 0 };
  const weightedPoints = graded.reduce(
    (sum, s) => sum + (gradePoints[s.grade!] ?? 0) * s.credits,
    0,
  );
  const gradedCredits = graded.reduce((sum, s) => sum + s.credits, 0);
  return {
    gpa: (weightedPoints / gradedCredits).toFixed(2),
    totalCredits,
    gradedCredits,
    gradedCount: graded.length,
  };
}

export function ChartView() {
  const pathname = usePathname();
  const tab = pathname.startsWith('/chart/timetable')
    ? 'timetable'
    : pathname.startsWith('/chart/pyqs')
      ? 'pyqs'
      : pathname.startsWith('/chart/mock')
        ? 'mock'
        : 'subjects';

  const lead = {
    subjects: 'Everything you are taking this term, how far through each one you are, and the GPA those grades add up to.',
    timetable: 'Your week at a glance. Rooms and times as your college publishes them.',
    pyqs: 'Past exam papers by subject and year. The fastest way to find out what a paper actually asks.',
    mock: 'Timed practice papers. Same shape as the real thing, with a score at the end and no consequences.',
  }[tab];

  return (
    <Page rail={<ChartRail />}>
      <PageHeader zone="chart" title="Your semester" lead={lead} />
      <ZoneTabs />

      {tab === 'subjects' && <Subjects />}
      {tab === 'timetable' && <Timetable />}
      {tab === 'pyqs' && <PastPapers />}
      {tab === 'mock' && <Mocks />}
    </Page>
  );
}

/* ── subjects ─────────────────────────────────────────────────────────────── */

function Subjects() {
  const { gpa, totalCredits, gradedCount } = computeGPA(subjects);

  return (
    <>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-[22px] p-[18px]" style={{ background: PASTEL.green.fill, color: INK }}>
          <p
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]"
            style={{ color: inkAlpha(0.55) }}
          >
            Current GPA
            <Explain
              on="ink"
              text="Each grade is worth points, weighted by that subject's credits, then divided by the credits that have been graded. Ungraded subjects are left out."
            />
          </p>
          <p className="mt-2 text-[30px] font-extrabold leading-none tabular-nums">
            {gpa}
            <span className="ml-1.5 text-[15px] font-bold">/ 10</span>
          </p>
          <p className="mt-1.5 text-[11.5px] font-semibold" style={{ color: inkAlpha(0.6) }}>
            From {gradedCount} graded subject{gradedCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-[22px] p-[18px]" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
            Credits this term
          </p>
          <p className="mt-2 text-[30px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
            {totalCredits}
          </p>
          <p className="mt-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
            Across {subjects.length} subjects
          </p>
        </div>

        <div className="rounded-[22px] p-[18px]" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
            Syllabus covered
          </p>
          <p className="mt-2 text-[30px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
            {Math.round(subjects.reduce((s, x) => s + x.progress, 0) / Math.max(1, subjects.length))}
            <span className="text-[15px] font-bold">%</span>
          </p>
          <p className="mt-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
            Average across all subjects
          </p>
        </div>
      </div>

      <Section title="Subjects" hint="Progress is how much of the published syllabus you have covered.">
        <ul className="overflow-hidden rounded-[24px]" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}>
          {subjects.map((s, i) => (
            <motion.li
              key={s.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-5"
              style={i > 0 ? { borderTop: '1px solid var(--line)' } : undefined}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold text-[var(--ink)]">{s.name}</p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
                  {s.code} · {s.credits} credits
                </p>
              </div>
              <div className="w-full shrink-0 sm:w-[190px]">
                <Meter
                  value={s.progress}
                  hue={s.progress === 100 ? 'mint' : 'green'}
                  height={5}
                  caption={`${s.progress}% covered`}
                />
              </div>
              <div className="shrink-0">
                {s.grade ? (
                  <Chip variant="solid" hue="mint">
                    Graded {s.grade}
                  </Chip>
                ) : (
                  <Chip>In progress</Chip>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/* ── timetable ────────────────────────────────────────────────────────────── */

function Timetable() {
  const byDay = DAYS.reduce<Record<string, typeof timetable>>((acc, d) => {
    acc[d] = timetable.filter((s) => s.day === d).sort((a, b) => a.time.localeCompare(b.time));
    return acc;
  }, {});
  const maxRows = Math.max(1, ...DAYS.map((d) => byDay[d].length));

  return (
    <div
      className="overflow-hidden rounded-[24px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <caption className="sr-only">Weekly class timetable</caption>
          <thead>
            <tr>
              {DAYS.map((d) => (
                <th
                  key={d}
                  scope="col"
                  className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]"
                  style={{ borderBottom: '1px solid var(--line)' }}
                >
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maxRows }, (_, rowIdx) => (
              <tr key={rowIdx}>
                {DAYS.map((d) => {
                  const slot = byDay[d][rowIdx];
                  return (
                    <td
                      key={d}
                      className="px-4 py-3 align-top"
                      style={{ borderBottom: '1px solid var(--line)' }}
                    >
                      {slot ? (
                        <div
                          className="on-pastel rounded-[12px] px-3 py-2"
                          style={{ background: PASTEL.green.wash }}
                        >
                          <p className="text-[12.5px] font-bold text-[var(--ink)]">
                            {slot.subject}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-[var(--ink-2)]">
                            {slot.time} · {slot.room}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[12px] text-[var(--ink-3)]">Free</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── past papers ──────────────────────────────────────────────────────────── */

function PastPapers() {
  if (pyqs.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        hue="green"
        title="No past papers uploaded yet"
        body="Papers appear here as your college adds them. Ask a senior for a scan and it can be uploaded from the admin panel."
      />
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {pyqs.map((p) => (
        <li
          key={p.id}
          className="flex items-center gap-3 rounded-[20px] p-4"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
            style={{ background: PASTEL.peach.fill, color: INK }}
          >
            <FileText size={17} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold text-[var(--ink)]">{p.title}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
              {p.subject} · {p.year}
            </p>
          </div>
          <a
            href={'#'}
            aria-label={`Download ${p.title}`}
            className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold transition-colors"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            <Download size={13} strokeWidth={2.2} />
            PDF
          </a>
        </li>
      ))}
    </ul>
  );
}

/* ── mocks ────────────────────────────────────────────────────────────────── */

function Mocks() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {mockExams.map((m) => (
        <li
          key={m.id}
          className="flex items-center gap-3 rounded-[20px] p-4"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
            style={{ background: PASTEL.blue.fill, color: INK }}
          >
            <ClipboardCheck size={17} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-bold text-[var(--ink)]">{m.subject} mock</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
              {m.questions} questions · {m.durationMin} minutes
            </p>
          </div>
          <Link
            href="/prove"
            className="shrink-0 rounded-full px-4 py-2 text-[12px] font-bold transition-transform hover:scale-105"
            style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          >
            Start
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ── rail ─────────────────────────────────────────────────────────────────── */

function ChartRail() {
  const today = DAYS[Math.min(Math.max(new Date().getDay() - 1, 0), 4)];
  const todaySlots = timetable
    .filter((s) => s.day === today)
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="flex items-center gap-2 text-[13.5px] font-bold text-[var(--ink)]">
          <CalendarDays size={15} strokeWidth={2.1} />
          {today} classes
        </p>
        {todaySlots.length === 0 ? (
          <p className="mt-2 text-[12px] leading-[1.5] text-[var(--ink-2)]">
            Nothing timetabled. A clear day is a good day to clear a course.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2.5">
            {todaySlots.map((s, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[12.5px] font-bold text-[var(--ink)]">
                  {s.subject}
                </span>
                <span className="shrink-0 text-[11.5px] font-semibold text-[var(--ink-2)]">
                  {s.time}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href="/chart/mock"
        className="flex items-center gap-3 rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
          style={{ background: PASTEL.gold.fill, color: INK }}
        >
          <GraduationCap size={18} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[var(--ink)]">
            {mockExams.length} mock papers ready
          </span>
          <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
            Rehearse under time before the real one
          </span>
        </span>
      </Link>
    </>
  );
}
