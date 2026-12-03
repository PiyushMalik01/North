'use client';

import Link from 'next/link';
import { formatMinutes, type useSnapshot } from '@/lib/dashboard/metrics';

type Snap = ReturnType<typeof useSnapshot>;

/** The side column: time put in, and a way on to the skill map. */
export function HaloRail({ snap, activeDays }: { snap: Snap; activeDays: number }) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Time on North</p>
        <p className="mt-2 text-[24px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
          {formatMinutes(snap.materials.minutesDone)}
        </p>
        <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          Added up from the length of every lesson you have ticked off. Active on {activeDays} of
          the last 30 days.
        </p>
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
