'use client';

import { BookOpen } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useLoad } from '@/components/perch/api';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import type { SubjectSummary } from '@/lib/subjects/service';
import { LoadError } from './LoadError';
import { MockBlocks } from './MockBlocks';

/** /chart/mock: pick a subject (kept in ?tree=), then sit one of its mocks or the exam-eve sprint. */
export default function MockView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const subjects = useLoad<{ subjects: SubjectSummary[] }>('/api/subjects');
  const list = subjects.data?.subjects ?? [];
  const tree = params.get('tree') ?? list[0]?.slug ?? null;

  return (
    <Page>
      <PageHeader
        zone="chart"
        title="Mock exams"
        lead="Sit a timed mock for a subject, or take the exam-eve sprint the night before."
      />
      <ZoneTabs />
      <div className="max-w-[760px] space-y-5">
        {subjects.error ? (
          <LoadError error={subjects.error} what="load your subjects" onRetry={subjects.reload} />
        ) : !subjects.data ? (
          <div className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)] motion-reduce:animate-none" aria-busy="true" />
        ) : list.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No subjects to sit a mock for yet"
            body="Mocks and sprints belong to a subject. Once one is available to you, it shows up here."
          />
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="mock-subject" className="text-[12px] font-bold text-[var(--ink)]">
                Subject
              </label>
              <select
                id="mock-subject"
                value={tree ?? ''}
                onChange={(e) => router.replace(`${pathname}?tree=${encodeURIComponent(e.target.value)}`)}
                className="min-h-[44px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--panel)] px-3 text-[13.5px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:max-w-[360px]"
              >
                {tree && !list.some((s) => s.slug === tree) && <option value={tree}>{tree}</option>}
                {list.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            {tree && <MockBlocks key={tree} tree={tree} />}
          </>
        )}
      </div>
    </Page>
  );
}
