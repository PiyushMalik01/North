'use client';

import Link from 'next/link';
import { Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants';
import { useToday } from './useToday';

/** One line when proven skills are dim. Nothing when none are, and nothing before the count is known. */
export function DimLink({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <Link
      href={ROUTES.SPARK_RELIGHT}
      className={cn(
        'flex min-h-11 items-center gap-2 rounded-[14px] bg-[var(--panel-2)] px-3 py-2 text-[13px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
        className
      )}
    >
      <Moon size={14} aria-hidden className="shrink-0" />
      <span className="min-w-0">
        {count === 1 ? '1 proven skill is dim' : `${count} proven skills are dim`}. See how to relight {count === 1 ? 'it' : 'them'}.
      </span>
    </Link>
  );
}

/** The same line for a screen that has no Today read of its own. */
export function DimLinkToday({ className }: { className?: string }) {
  const { today } = useToday();
  return <DimLink count={today?.dim.length ?? 0} className={className} />;
}
