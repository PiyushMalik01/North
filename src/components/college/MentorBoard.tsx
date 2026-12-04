'use client';

import { Panel } from '@/components/app/ui/Panel';
import { describe, useLoad } from '@/components/perch/api';
import { LoadFailed, Skeleton } from '@/components/perch/parts';

interface Mentor {
  id: string;
  name: string | null;
  mentorPoints: number;
  helpfulCount: number;
}

/** Top teachers and college admins of the college by mentor points. */
export default function MentorBoard({ slug }: { slug: string }) {
  const { data, error, loading, reload } = useLoad<{ items: Mentor[] }>(`/api/colleges/${slug}/mentors`);
  return (
    <Panel as="section" className="min-w-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Mentor board</h2>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">Teachers and college admins ranked by mentor points. A helpful answer earns 5.</p>
      <div className="mt-3">
        {loading && <Skeleton rows={2} />}
        {error && !data && <LoadFailed text={describe(error, 'load the mentor board')} onRetry={reload} />}
        {data && data.items.length === 0 && (
          <p className="text-[13px] text-[var(--ink-2)]">No teachers here yet. Apply to teach below and be the first.</p>
        )}
        {data && data.items.length > 0 && (
          <ol aria-label="Mentors" className="flex flex-col gap-1">
            {data.items.map((m, i) => (
              <li key={m.id} className="flex min-h-11 items-center gap-3">
                <span className="w-6 shrink-0 text-[13px] font-bold text-[var(--ink-2)]">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{m.name ?? '(no name)'}</span>
                <span className="shrink-0 text-[13px] font-bold">{m.mentorPoints} pts</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Panel>
  );
}
