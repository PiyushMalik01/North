'use client';

import { FileQuestion } from 'lucide-react';
import { useLoad } from '@/components/perch/api';
import { EmptyState } from '@/components/app/ui/EmptyState';
import type { MockList, SprintInfo } from '@/lib/assessments/types';
import { LoadError } from './LoadError';
import { MockCard } from './MockCard';
import { SprintCard } from './SprintCard';

const Skeleton = () => (
  <div className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)] motion-reduce:animate-none" aria-busy="true" />
);

/** The mocks and the sprint of one subject. Keyed by the subject by its parent, so a new subject starts clean. */
export function MockBlocks({ tree }: { tree: string }) {
  const q = encodeURIComponent(tree);
  const mocks = useLoad<MockList>(`/api/mocks?tree=${q}`);
  const sprint = useLoad<SprintInfo>(`/api/sprint?tree=${q}`);

  return (
    <div className="space-y-6">
      <section aria-labelledby="mock-heading" className="space-y-3">
        <h2 id="mock-heading" className="text-[15px] font-bold text-[var(--ink)]">
          Mock exams
        </h2>
        {mocks.error ? (
          <LoadError error={mocks.error} what="load the mock exams" onRetry={mocks.reload} />
        ) : !mocks.data ? (
          <Skeleton />
        ) : mocks.data.mocks.length === 0 ? (
          <EmptyState
            size="inline"
            icon={FileQuestion}
            title="No mock exams for this subject yet"
            body="A mock appears once the subject has enough practice questions to draw from."
          />
        ) : (
          <ul className="space-y-3">
            {mocks.data.mocks.map((m) => (
              <MockCard key={`${m.scope}:${m.skillId ?? m.slug}`} mock={m} onConflict={mocks.reload} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="sprint-heading" className="space-y-3">
        <h2 id="sprint-heading" className="text-[15px] font-bold text-[var(--ink)]">
          Exam-eve sprint
        </h2>
        {sprint.error ? (
          <LoadError error={sprint.error} what="load the sprint" onRetry={sprint.reload} />
        ) : !sprint.data ? (
          <Skeleton />
        ) : (
          <SprintCard sprint={sprint.data} onConflict={sprint.reload} />
        )}
      </section>
    </div>
  );
}
