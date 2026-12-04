'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { Pills } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { ROUTES } from '@/constants';
import type { LibrarySubject } from '@/lib/colleges/library';
import { sem } from './labels';
import { useCollegeData } from './useCollege';

const YEARS = ['1', '2', '3'];
const ONE = { PYQ: 'past paper', NOTES: 'note', BOOK: 'book' } as const;
const MANY = { PYQ: 'past papers', NOTES: 'notes', BOOK: 'books' } as const;

/** Every subject in years 1 to 3, with its past papers, notes and books one click away. */
export function LibraryView() {
  const state = useCollegeData<{ subjects: LibrarySubject[] }>('library');
  const [year, setYear] = useState('1');
  const [q, setQ] = useState('');
  const all = useMemo(() => (state.s === 'ready' ? state.data.subjects : []), [state]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((s) =>
      needle
        ? `${s.name} ${s.code ?? ''} ${s.branches.join(' ')}`.toLowerCase().includes(needle)
        : String(s.year) === year
    );
  }, [all, q, year]);

  const options = YEARS.map((y) => ({
    value: y,
    label: `Year ${y}`,
    count: all.filter((s) => String(s.year) === y).length,
  }));

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Study library"
        lead={
          state.s === 'ready'
            ? `${state.college.name}: syllabus, past papers, notes, slides and books for every subject.`
            : 'Syllabus, past papers, notes, slides and books for every subject.'
        }
      />
      <ZoneTabs />
      {state.s === 'loading' && <Panel className="h-40 animate-pulse">{null}</Panel>}
      {state.s === 'none' && (
        <EmptyState
          title="Join your college first"
          body="The library is for verified members of a college."
        />
      )}
      {state.s === 'error' && <EmptyState title="Something went wrong" body={state.message} />}
      {state.s === 'ready' && all.length === 0 && (
        <EmptyState
          title="No subjects yet"
          body="Your college's subjects appear here once they are added."
        />
      )}
      {state.s === 'ready' && all.length > 0 && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 min-[720px]:flex-row min-[720px]:items-center min-[720px]:justify-between">
            <Pills
              options={options}
              value={q ? '' : year}
              onChange={(v) => (setYear(v), setQ(''))}
              layoutId="library-year"
              ariaLabel="Year"
            />
            <label className="flex min-h-[42px] w-full items-center gap-2 rounded-full bg-[var(--panel)] px-4 min-[720px]:w-80">
              <Search size={15} aria-hidden className="text-[var(--ink-3)]" />
              <span className="sr-only">Search subjects</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search a subject, code or branch"
                className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--ink-3)]"
              />
            </label>
          </div>
          {shown.length === 0 ? (
            <EmptyState
              title="No subject matches"
              body="Try a shorter word, or the subject code."
            />
          ) : (
            <ul className="grid gap-3 min-[720px]:grid-cols-2 min-[1100px]:grid-cols-3">
              {shown.map((s) => (
                <li key={s.id} className="min-w-0">
                  <SubjectCard s={s} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Page>
  );
}

function SubjectCard({ s }: { s: LibrarySubject }) {
  const total = Object.values(s.counts).reduce((a, b) => a + (b ?? 0), 0);
  const top = (['PYQ', 'NOTES', 'BOOK'] as const).filter((k) => s.counts[k]);
  return (
    <Link
      href={`${ROUTES.HUDDLE_COLLEGE_LIBRARY}/${s.slug}`}
      className="block h-full rounded-[24px] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
    >
      <Panel interactive className="h-full min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-3)]">
          {s.code ? `${s.code} · ` : ''}Year {s.year} · {sem(s.semester)}
        </p>
        <h2 className="mt-1 text-[15px] font-bold leading-snug tracking-[-0.01em]">{s.name}</h2>
        <p className="mt-1 line-clamp-1 text-[12.5px] text-[var(--ink-2)]">
          {s.branches.join(', ')}
        </p>
        <p className="mt-3 text-[12.5px] font-semibold text-[var(--ink-2)]">
          {total} {total === 1 ? 'link' : 'links'}
          {top.length > 0 &&
            ` · ${top.map((k) => `${s.counts[k]} ${(s.counts[k] === 1 ? ONE : MANY)[k]}`).join(' · ')}`}
        </p>
      </Panel>
    </Link>
  );
}
