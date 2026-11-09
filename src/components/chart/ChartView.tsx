'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { useAcademics, useSemesterView } from '@/lib/academics/hooks';
import type { AcademicsSnapshot } from '@/lib/academics/types';
import { ChartRail } from './ChartRail';
import { DeadlinesTab } from './DeadlinesTab';
import { ActionButton, messageOf } from '@/components/app/ui/form';
import { PapersTab } from './PapersTab';
import { AddSemesterDialog, SemesterBar } from './SemesterBar';
import { SubjectsTab } from './SubjectsTab';
import { TimetableTab } from './TimetableTab';

/**
 * chart: the academic half of the learning OS.
 *
 * Everything here is the student's own data from /api/academics: their
 * semesters and subjects, the grades those add up to, the week's classes, what
 * is due, and the past papers and mocks uploaded for their course codes.
 */

type Tab = 'subjects' | 'timetable' | 'deadlines' | 'pyqs' | 'mock';

const LEAD: Record<Tab, string> = {
  subjects:
    'Your subjects this semester, how far through each syllabus you are, and the SGPA and CGPA your grades add up to.',
  timetable: 'Your week, class by class. Today is highlighted.',
  deadlines: 'Exams, assignments, quizzes and project submissions, nearest first.',
  pyqs: 'Past exam papers for the subjects you are taking. The fastest way to learn what a paper actually asks.',
  mock: 'Timed practice papers for your subjects. The same shape as the real thing, with no consequences.',
};

function tabOf(pathname: string): Tab {
  if (pathname.startsWith('/chart/timetable')) return 'timetable';
  if (pathname.startsWith('/chart/deadlines')) return 'deadlines';
  if (pathname.startsWith('/chart/pyqs')) return 'pyqs';
  if (pathname.startsWith('/chart/mock')) return 'mock';
  return 'subjects';
}

export function ChartView() {
  const tab = tabOf(usePathname());
  const { data, isPending, error, refetch } = useAcademics();

  return (
    <Page rail={data ? <RailFor data={data} /> : undefined}>
      <PageHeader zone="chart" title="Your semester" lead={LEAD[tab]} />
      <ZoneTabs />
      {isPending ? (
        <Loading />
      ) : error ? (
        <div
          role="alert"
          className="rounded-[24px] bg-[var(--panel)] p-6 ring-1 ring-[var(--line)]"
        >
          <p className="text-[15px] font-bold text-[var(--ink)]">Your semester could not load</p>
          <p className="mt-1 text-[13px] text-[var(--ink-2)]">{messageOf(error)}</p>
          <ActionButton className="mt-4" tone="quiet" onClick={() => void refetch()}>
            Try again
          </ActionButton>
        </div>
      ) : data.semesters.length === 0 ? (
        <FirstRun />
      ) : (
        <Body data={data} tab={tab} />
      )}
    </Page>
  );
}

function RailFor({ data }: { data: AcademicsSnapshot }) {
  const { current } = useSemesterView(data);
  return <ChartRail data={data} semester={current} />;
}

function Body({ data, tab }: { data: AcademicsSnapshot; tab: Tab }) {
  const { current } = useSemesterView(data);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const semester = data.semesters.find((s) => s.id === viewingId) ?? current ?? data.semesters[0];
  const semesterScoped = tab === 'subjects' || tab === 'timetable';

  return (
    <>
      {semesterScoped && (
        <SemesterBar semesters={data.semesters} viewingId={semester.id} onView={setViewingId} />
      )}
      {tab === 'subjects' && <SubjectsTab data={data} semester={semester} />}
      {tab === 'timetable' && <TimetableTab data={data} semester={semester} />}
      {tab === 'deadlines' && <DeadlinesTab data={data} semester={semester} />}
      {tab === 'pyqs' && <PapersTab data={data} kind="PYQ" />}
      {tab === 'mock' && <PapersTab data={data} kind="MOCK" />}
    </>
  );
}

/** A brand new student has no semesters: one clear first step, nothing else. */
function FirstRun() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-start gap-5 rounded-[28px] bg-[var(--c-green)]/30 p-7 ring-1 ring-[var(--c-green-d)]/40 sm:p-9">
      <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[var(--c-green)] text-[var(--ink)]">
        <GraduationCap size={22} strokeWidth={1.9} aria-hidden />
      </span>
      <div>
        <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
          Set up your semester
        </h2>
        <p className="mt-2 max-w-[56ch] text-[14px] leading-[1.6] text-[var(--ink-2)]">
          Tell North which semester you are in, then add your subjects. Your timetable, deadlines,
          grades and past papers all hang off them, and your dashboard starts showing today&apos;s
          classes and what is due next.
        </p>
      </div>
      <ActionButton onClick={() => setOpen(true)}>Add my semester</ActionButton>
      <AddSemesterDialog open={open} onOpenChange={setOpen} taken={[]} />
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Loading your semester</span>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-[68px] animate-pulse rounded-[20px] bg-[var(--panel)] motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}
