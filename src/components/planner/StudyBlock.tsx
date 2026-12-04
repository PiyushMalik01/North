'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import type { TimetableSession } from '@/lib/planner/timetable';
import { formatMinutes } from '@/lib/planner/life';
import { cn } from '@/lib/utils';

/**
 * One study block. Today and the last few days can be ticked; days ahead are
 * read-only, because nothing has been studied there yet.
 */
export function StudyBlock({
  session,
  canTick,
  busy,
  onTick,
}: {
  session: TimetableSession;
  canTick: boolean;
  busy: boolean;
  onTick: (done: boolean) => void;
}) {
  const done = session.status === 'DONE';
  const missed = session.status === 'MISSED';

  return (
    <li
      className="flex items-center gap-3 rounded-[16px] px-3 py-2.5"
      style={{
        background: done ? 'var(--panel-2)' : 'var(--panel)',
        border: '1px solid var(--line)',
      }}
    >
      {canTick ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={`${done ? 'Untick' : 'Tick'} ${session.name}, ${formatMinutes(session.minutes)}`}
          disabled={busy}
          onClick={() => onTick(!done)}
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-60'
          )}
          style={{
            background: done ? 'var(--active)' : 'transparent',
            color: done ? 'var(--active-fg)' : 'var(--ink-3)',
            border: done ? 'none' : '1.5px solid var(--line-2)',
          }}
        >
          {done && <Check size={18} strokeWidth={2.6} aria-hidden />}
        </button>
      ) : (
        <span
          aria-hidden
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: 'var(--ink-3)' }}
        />
      )}
      <span className="min-w-0 flex-1">
        <Link
          href={`/skills/${session.slug}`}
          className={cn(
            'block truncate text-[13.5px] font-bold text-[var(--ink)] hover:underline focus-visible:underline',
            done && 'line-through decoration-[var(--ink-3)]'
          )}
        >
          {session.name}
        </Link>
        <span className="text-[11.5px] font-semibold text-[var(--ink-3)]">
          {formatMinutes(session.minutes)}
          {missed && ' · missed'}
          {session.lighter && !missed && ' · lighter day'}
        </span>
      </span>
    </li>
  );
}
