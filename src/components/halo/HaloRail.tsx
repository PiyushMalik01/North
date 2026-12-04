'use client';

import Link from 'next/link';
import { formatMinutes, type useSnapshot } from '@/lib/dashboard/metrics';
import { useActivityStatus } from '@/lib/activity/useActivity';
import { Pending } from './StreakPanel';

type Snap = ReturnType<typeof useSnapshot>;

/** The side column: time put in, how many courses you finish, and a way on to the skill map. */
export function HaloRail({ snap, activeDays }: { snap: Snap; activeDays: number | null }) {
  const activity = useActivityStatus();
  const logged = activity === 'ready' && activeDays !== null;
  const started = snap.courses.inProgress.length + snap.courses.completed.length;

  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Time on North</p>
        <p className="mt-2 text-[24px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
          {logged ? formatMinutes(snap.materials.minutesDone) : <Pending status={activity} />}
        </p>
        <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          Added up from the length of every lesson you have ticked off.
          {logged && ` Active on ${activeDays} of the last 30 days.`}
        </p>
        {snap.status === 'ready' && (
          <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
            {started === 0
              ? 'No courses started yet.'
              : `${snap.courses.completed.length} finished of ${started} started.`}
          </p>
        )}
      </div>

      <Link
        href="/trace/map"
        className="rounded-[24px] p-[18px] transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <p className="text-[13px] font-bold text-[var(--ink)]">
          {snap.nodes.total - snap.nodes.done} skills still unproven
        </p>
        <p className="mt-1 text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Open the map to see which ones are within reach right now.
        </p>
      </Link>
    </>
  );
}
