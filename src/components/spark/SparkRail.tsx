'use client';

import Link from 'next/link';
import { ROUTES } from '@/constants';
import { Meter } from '@/components/app/ui/Meter';
import { Panel } from '@/components/app/ui/Panel';
import type { useSnapshot } from '@/lib/dashboard/metrics';

/** The side column: what can be claimed now, the streak, and where to earn more. */
export function SparkRail({
  snap,
  claimable,
}: {
  snap: ReturnType<typeof useSnapshot>;
  claimable: number;
}) {
  return (
    <>
      <Panel tone="mint">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-60">
          Waiting for you
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {claimable}
          <span className="ml-1.5 text-[14px] font-bold">
            quest{claimable === 1 ? '' : 's'} ready
          </span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5] opacity-70">
          {claimable > 0
            ? 'You did the work. Claim it to bank the XP.'
            : 'Quests finish themselves as you learn. Come back to claim.'}
        </p>
      </Panel>

      <Panel tone="cream">
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Streak</p>
        <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          {snap.activeToday
            ? `Today already counts. You are ${snap.streak} day${snap.streak === 1 ? '' : 's'} in.`
            : 'Nothing logged today. A daily quest is the fastest way to keep the streak.'}
        </p>
        <div className="mt-3">
          <Meter
            value={(snap.weekActiveDays / 7) * 100}
            hue="gold"
            height={6}
            caption={`${snap.weekActiveDays} of the last 7 days active`}
          />
        </div>
      </Panel>

      <Link
        href="/trace"
        className="rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        <Panel interactive>
          <p className="text-[13px] font-bold text-[var(--ink)]">Quests count what you do</p>
          <p className="mt-1 text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
            Lessons and skill tests are counted for you. Your path is where they live.
          </p>
        </Panel>
      </Link>

      <Link
        href={ROUTES.SPARK_RANKED}
        className="rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        <Panel interactive>
          <p className="text-[13px] font-bold text-[var(--ink)]">Ranked Set</p>
          <p className="mt-1 text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
            Ten questions a week. Call your score first; it moves your rank, not your points.
          </p>
        </Panel>
      </Link>
    </>
  );
}
