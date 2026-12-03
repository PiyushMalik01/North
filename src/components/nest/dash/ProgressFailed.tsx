'use client';

import { useSession } from 'next-auth/react';
import { Panel } from '@/components/app/ui/Panel';
import { useProgressStore } from '@/store/progressStore';

/** Shown once on the dashboard when the learner's progress did not load. */
export function ProgressFailed() {
  const userId = useSession().data?.user?.id;
  const retry = useProgressStore((s) => s.hydrate);

  return (
    <Panel className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[13.5px] font-semibold text-[var(--ink)]">Could not load your progress.</p>
      <button
        type="button"
        disabled={!userId}
        onClick={() => userId && void retry(userId)}
        className="rounded-full bg-[var(--active)] px-5 py-2.5 text-[13px] font-bold text-[var(--active-fg)] transition-transform hover:scale-[1.03] disabled:opacity-50"
      >
        Try again
      </button>
    </Panel>
  );
}
