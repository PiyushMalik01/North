'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, Library } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Panel } from '@/components/app/ui/Panel';
import { describe, useLoad } from '@/components/perch/api';
import { ROUTES } from '@/constants';
import { paperStatusLine } from '@/lib/papers/logic';
import type { PaperRow, SubjectOption } from '@/lib/papers/client';
import { BUTTON_PRIMARY, BUTTON_QUIET, LoadFailed, PlainText, Skeleton, sourceLabel } from './parts';

function PaperCard({ p }: { p: PaperRow }) {
  const href = p.runningAttemptId ? `${ROUTES.CHART_PYQ_ATTEMPT}/${p.runningAttemptId}` : `${ROUTES.CHART_PYQS}/${p.slug}`;
  return (
    <Panel as="li" tone="white" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <Chip variant={p.source === 'NORTH_PRACTICE' ? 'solid' : 'quiet'} hue="gold">
          {sourceLabel(p)}
        </Chip>
        <h3 className="mt-2 break-words text-[15px] font-bold text-[var(--ink)]">{p.title}</h3>
        <PlainText className="mt-1 text-[12.5px] text-[var(--ink-2)]">
          {`${p.minutes} minutes, ${p.questions} ${p.questions === 1 ? 'question' : 'questions'}, ${p.choiceMarks + p.writtenMarks} marks`}
        </PlainText>
        <p className="mt-1 text-[12.5px] text-[var(--ink-2)]">
          {paperStatusLine(p)}
        </p>
      </div>
      <Link
        href={href}
        aria-label={`${p.runningAttemptId ? 'Resume' : 'Open'}: ${p.title}`}
        className={p.runningAttemptId ? BUTTON_PRIMARY : BUTTON_QUIET}
      >
        {p.runningAttemptId ? 'Resume' : 'Open'}
      </Link>
    </Panel>
  );
}

function Papers({ tree }: { tree: string }) {
  const { data, error, loading, reload } = useLoad<{ papers: PaperRow[] }>(`/api/papers?tree=${encodeURIComponent(tree)}`);
  if (error) return <LoadFailed message={describe(error, 'load the papers')} status={error.status} onRetry={reload} />;
  if (loading || !data) return <Skeleton />;
  if (data.papers.length === 0)
    return (
      <EmptyState
        icon={BookOpen}
        title="No papers for this subject yet"
        body="Papers appear here once they are published. Pick another subject or check back later."
      />
    );
  return (
    <ul className="flex flex-col gap-3" aria-label="Papers">
      {data.papers.map((p) => (
        <PaperCard key={p.slug} p={p} />
      ))}
    </ul>
  );
}

export default function PaperList() {
  const router = useRouter();
  const pathname = usePathname();
  const asked = useSearchParams().get('tree');
  const subjects = useLoad<{ subjects: SubjectOption[] }>('/api/subjects');
  const list = subjects.data?.subjects ?? [];
  // A tree in the address that the learner cannot read falls back to the first subject.
  const tree = list.find((s) => s.slug === asked)?.slug ?? list[0]?.slug ?? null;

  return (
    <Page>
      <PageHeader
        zone="chart"
        title="Past papers"
        lead="Practise on a paper against the clock, then mark yourself. Each paper says plainly whether it is a North practice paper or a real college exam."
      />
      <ZoneTabs />
      {subjects.error ? (
        <LoadFailed message={describe(subjects.error, 'load your subjects')} status={subjects.error.status} onRetry={subjects.reload} />
      ) : subjects.loading ? (
        <Skeleton />
      ) : !tree ? (
        <EmptyState
          icon={Library}
          title="No subjects to show papers for"
          body="Papers belong to a subject. Follow a subject first and its papers will show up here."
          action={{ label: 'Find a subject', href: '/chart' }}
        />
      ) : (
        <>
          <div className="mb-4">
            <label htmlFor="pyq-subject" className="mb-1 block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
              Subject
            </label>
            <select
              id="pyq-subject"
              value={tree}
              onChange={(e) => router.push(`${pathname}?tree=${encodeURIComponent(e.target.value)}`)}
              className="min-h-[44px] w-full max-w-[420px] rounded-[14px] border border-[var(--line-2)] bg-[var(--panel)] px-3 text-[14px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--active)]"
            >
              {list.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <Papers key={tree} tree={tree} />
        </>
      )}
    </Page>
  );
}
