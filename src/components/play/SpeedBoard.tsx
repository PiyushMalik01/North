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

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
};

/** The small line under the solved count. A row from the server is read defensively: a missing field never breaks the board. */
function detail(r: SpeedRow): string {
  if (!r.solved) return 'No solves yet';
  const tries = r.tries ?? 0;
  const time = r.calm ? 'Time hidden (calm mode)' : r.seconds == null ? '-' : clock(r.seconds);
  return `${tries} ${tries === 1 ? 'try' : 'tries'}, ${time}`;
}

/** The week's Daily One-Shot among the learner and their friends. Under the puzzle, never in front of it. */
export function SpeedBoard() {
  const { rows, error, retry } = useSpeedBoard();
  const alone = rows?.length === 1;
  const allZero = !!rows && rows.every((r) => !r.solved);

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
              <li key={r.id} className={cn('flex min-h-11 flex-wrap items-center gap-x-3 gap-y-0.5 rounded-[12px] px-3 py-1.5', r.you ? 'bg-[var(--panel-2)]' : '')}>
                <span className="w-6 shrink-0 text-right text-[13px] font-extrabold tabular-nums text-[var(--ink-2)]">{r.rank}</span>
                <span aria-hidden className="shrink-0"><BuiltAvatar value={r.avatar} size={32} label="" /></span>
                <span className="min-w-0 flex-1 basis-32 break-words text-[13.5px] font-semibold text-[var(--ink)]">
                  {r.name || 'Learner'}
                  {r.you && <span className="ml-1.5 text-[12px] font-bold text-[var(--ink-2)]">(You)</span>}
                </span>
                <span className="w-full pl-20 text-left text-[12.5px] tabular-nums sm:w-auto sm:shrink-0 sm:pl-0 sm:text-right text-[var(--ink)]">
                  <span className="block font-bold">{r.solved ?? 0} solved</span>
                  <span className="block text-[var(--ink-2)]">{detail(r)}</span>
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
