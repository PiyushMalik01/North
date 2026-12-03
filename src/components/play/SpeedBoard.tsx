'use client';

import Link from 'next/link';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { ZONES } from '@/constants/zones';
import type { SpeedRow } from '@/lib/play/speedboard';
import { cn } from '@/lib/utils';
import { readFault } from './api';
import { PRIMARY, SECONDARY } from './cards/parts';
import { useSpeedBoard } from './useSpeedBoard';

const PERCH = ZONES.find((z) => z.id === 'perch')?.href ?? '/perch';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function timeOf(r: SpeedRow): string {
  if (r.calm) return 'Calm mode';
  return r.seconds === null ? '-' : clock(r.seconds);
}

/** The week's Daily One-Shot among the learner and their friends. Under the puzzle, never in front of it. */
export function SpeedBoard() {
  const { rows, error, retry } = useSpeedBoard();
  const alone = rows?.length === 1;
  const allZero = !!rows && rows.every((r) => r.solved === 0);

  return (
    <Panel className="mt-4">
      <PanelTitle>This week with friends</PanelTitle>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">
        Ranked by puzzles solved, then tries, then time. Calm mode hides time.
      </p>
      {!rows && !error && <p role="status" className="mt-3 text-[13px] text-[var(--ink-2)]">Loading the board...</p>}
      {error && (
        <div role="alert" className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">
          <p>{readFault(error, 'the friends board')}</p>
          {error.status !== 401 && <button type="button" onClick={retry} className={`${PRIMARY} mt-2`}>Try again</button>}
        </div>
      )}
      {rows && (
        <>
          <ol aria-label="This week with friends" className="mt-3 flex flex-col gap-1.5">
            {rows.map((r) => (
              <li key={r.id} className={cn('flex min-h-11 items-center gap-3 rounded-[12px] px-3 py-1.5', r.you ? 'bg-[var(--panel-2)]' : '')}>
                <span className="w-6 shrink-0 text-right text-[13px] font-extrabold tabular-nums text-[var(--ink-2)]">{r.rank}</span>
                <BuiltAvatar value={r.avatar} size={32} label={`${r.name}'s avatar`} />
                <span className="min-w-0 flex-1 break-words text-[13.5px] font-semibold text-[var(--ink)]">
                  {r.name}
                  {r.you && <span className="ml-1.5 text-[12px] font-bold text-[var(--ink-2)]">(You)</span>}
                </span>
                <span className="shrink-0 text-right text-[12.5px] tabular-nums text-[var(--ink)]">
                  <span className="block font-bold">{r.solved} solved</span>
                  <span className="block text-[var(--ink-2)]">{r.tries} {r.tries === 1 ? 'try' : 'tries'}, {timeOf(r)}</span>
                </span>
              </li>
            ))}
          </ol>
          {alone && (
            <div className="mt-3">
              <p className="text-[13px] text-[var(--ink-2)]">Only you so far. Add friends to compare your week.</p>
              <Link href={PERCH} className={`${SECONDARY} mt-2 inline-flex items-center`}>Find friends</Link>
            </div>
          )}
          {allZero && <p className="mt-3 text-[13px] text-[var(--ink-2)]">Nobody has solved a puzzle this week yet.</p>}
        </>
      )}
    </Panel>
  );
}
