'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import type { useSnapshot } from '@/lib/dashboard/metrics';

/** What is ready to claim, the streak, and how XP is checked. */
export function SparkRail({
  snap,
  ready,
  unclaimedXp,
}: {
  snap: ReturnType<typeof useSnapshot>;
  ready: number;
  unclaimedXp: number;
}) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.mint.fill, color: INK }}>
        <p className="text-[12px] font-bold" style={{ color: inkAlpha(0.7) }}>
          Waiting for you
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {ready}
          <span className="ml-1.5 text-[14px] font-bold">quest{ready === 1 ? '' : 's'} ready</span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.72) }}>
          {ready > 0
            ? 'Verified and ready. Claiming banks the XP against your level.'
            : `${unclaimedXp} xp is still open in quests you have not finished.`}
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Streak</p>
        <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          {snap.activeToday
            ? `Today already counts. You are ${snap.streak} day${snap.streak === 1 ? '' : 's'} in.`
            : 'Nothing logged today. Finishing one lesson keeps the streak and the daily quest.'}
        </p>
        <div className="mt-3">
          <Meter
            value={(snap.weekActiveDays / 7) * 100}
            hue="gold"
            height={6}
            caption={`${snap.weekActiveDays} of the last 7 days active`}
          />
        </div>
      </div>

      <div className="rounded-[24px] bg-[var(--panel)] p-[18px] ring-1 ring-[var(--line)]">
        <p className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink)]">
          <ShieldCheck size={15} strokeWidth={2.1} aria-hidden />
          How XP is checked
        </p>
        <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          Lessons, courses and coding challenges count the moment the server records them. Anything
          outside North needs proof, approved by a teacher. Every point is logged with its source.
        </p>
        <Link
          href="/trace/courses"
          className="mt-2 inline-block text-[12px] font-bold text-[var(--ink)] underline underline-offset-4"
        >
          Find a lesson
        </Link>
      </div>
    </>
  );
}
