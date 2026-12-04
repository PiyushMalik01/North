'use client';

import Link from 'next/link';
import { Flame } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { useLoadStatus } from '@/lib/dashboard/metrics';
import { INK, PASTEL } from './ui/palette';

/** One round figure in the top bar, linking to the zone it comes from. */
export function StatusPill({
  href,
  label,
  short,
  fill,
  icon,
}: {
  href: string;
  label: string;
  short: string;
  fill: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold transition-transform hover:scale-105"
      style={{ background: fill, color: INK }}
    >
      {icon}
      <span className="tabular-nums">{short}</span>
    </Link>
  );
}

/** The streak, as a dash until the progress read has answered. Never a zero before then. */
export function StreakPill() {
  const streak = useProgressStore((s) => s.streakDays);
  const status = useLoadStatus();
  return (
    <StatusPill
      href="/halo"
      label={
        status === 'ready'
          ? `${streak} day streak`
          : status === 'failed'
            ? 'Streak not available'
            : 'Streak loading'
      }
      short={status === 'ready' ? `${streak}` : '-'}
      fill={PASTEL.gold.fill}
      icon={<Flame size={14} strokeWidth={2.2} />}
    />
  );
}
