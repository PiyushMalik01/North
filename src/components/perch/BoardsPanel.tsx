'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import type { BoardMetric, BoardRange, BoardResponse, BoardRow, BoardScope } from '@/lib/progress/boards';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { describe, useLoad } from './api';
import { LoadFailed, Skeleton, Who } from './parts';

const SCOPES: PillOption[] = [
  { value: 'friends', label: 'Friends' },
  { value: 'college', label: 'College' },
  { value: 'all', label: 'Everyone' },
];
const METRICS: PillOption[] = [
  { value: 'mastery', label: 'Mastery' },
  { value: 'consistency', label: 'Consistency' },
  { value: 'contribution', label: 'Contribution' },
];
const RANGES: PillOption[] = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
];

/** What a board's number counts, true for that metric and range. */
function unit(metric: BoardMetric, range: BoardRange, n: number): string {
  if (metric === 'mastery') return range === 'all' ? 'Aura' : 'points this week';
  if (metric === 'consistency') {
    const days = n === 1 ? 'day' : 'days';
    return range === 'all' ? `${days} best streak` : `${days} active this week`;
  }
  return range === 'all' ? 'contribution points' : 'points this week';
}

function Row({ row, metric, range }: { row: BoardRow; metric: BoardMetric; range: BoardRange }) {
  return (
    <li
      className={cn(
        'flex min-h-12 items-center gap-3 rounded-[14px] px-3 py-1.5',
        row.you ? 'bg-[var(--panel-2)]' : ''
      )}
      aria-current={row.you ? 'true' : undefined}
    >
      <span className="w-7 shrink-0 text-right text-[13px] font-bold tabular-nums text-[var(--ink-2)]">{row.rank}</span>
      <Who person={row} size={32} note={row.you ? 'You' : undefined} />
      {row.streak > 0 && (
        <span className="flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-[var(--ink-2)]" title={`${row.streak} day streak`}>
          <Flame size={13} aria-hidden />
          <span aria-label={`${row.streak} day streak`}>{row.streak}</span>
        </span>
      )}
      <span className="shrink-0 text-right text-[13px] font-bold tabular-nums text-[var(--ink)]">
        {row.value}
        <span className="block text-[10.5px] font-medium text-[var(--ink-2)]">{unit(metric, range, row.value)}</span>
      </span>
    </li>
  );
}

const SETTINGS_LINK = (
  <Link href={ROUTES.SETTINGS} className="font-semibold underline underline-offset-2">
    settings
  </Link>
);

function Notice({ board }: { board: BoardResponse }) {
  const text = 'rounded-[14px] bg-[var(--panel-2)] px-3 py-2.5 text-[13px] leading-[1.5] text-[var(--ink)]';
  if (board.scope === 'college' && board.college === null)
    return <p className={text}>Add your college to your profile in {SETTINGS_LINK} to see this board.</p>;
  if (board.scope !== 'friends' && !board.optedIn)
    return (
      <p className={text}>
        This board only lists people who chose to appear on it. You can switch yours on in {SETTINGS_LINK}.
      </p>
    );
  return null;
}

function BoardList({ board }: { board: BoardResponse }) {
  const { scope, metric, range, rows, me } = board;
  const noCollege = scope === 'college' && board.college === null;
  const alone = scope === 'friends' && rows.length === 1 && rows[0].you;
  return (
    <div className="flex flex-col gap-3">
      <Notice board={board} />
      {scope === 'college' && board.college && (
        <p className="text-[12.5px] text-[var(--ink-2)]">College on your profile: {board.college}</p>
      )}
      {!noCollege && rows.length === 0 && (
        <p className="py-6 text-center text-[13px] text-[var(--ink-2)]">Nobody is on this board yet.</p>
      )}
      {rows.length > 0 && (
        <ol className="flex flex-col gap-1">
          {rows.map((r) => (
            <Row key={r.id} row={r} metric={metric} range={range} />
          ))}
        </ol>
      )}
      {me && (
        <div className="border-t border-[var(--line)] pt-2">
          <ol>
            <Row row={me} metric={metric} range={range} />
          </ol>
        </div>
      )}
      {alone && (
        <p className="rounded-[14px] bg-[var(--panel-2)] px-3 py-2.5 text-[13px] text-[var(--ink)]">
          You are the only one here. <a href="#perch-add" className="font-semibold underline underline-offset-2">Add a friend</a> to
          compare scores.
        </p>
      )}
    </div>
  );
}

export default function BoardsPanel({ refreshKey }: { refreshKey: number }) {
  const [scope, setScope] = useState<BoardScope>('friends');
  const [metric, setMetric] = useState<BoardMetric>('mastery');
  const [range, setRange] = useState<BoardRange>('week');
  // The key makes a friends change reload the board; the three values make a pill change show a skeleton.
  const { data, error, loading, reload } = useLoad<BoardResponse>(
    `/api/leaderboard?scope=${scope}&metric=${metric}&range=${range}&k=${refreshKey}`
  );

  return (
    <Panel as="section">
      <PanelTitle>Leaderboard</PanelTitle>
      <div className="mt-3 flex flex-col gap-2">
        <Pills options={SCOPES} value={scope} onChange={(v) => setScope(v as BoardScope)} layoutId="perch-scope" ariaLabel="Who to compare with" />
        <Pills options={METRICS} value={metric} onChange={(v) => setMetric(v as BoardMetric)} layoutId="perch-metric" ariaLabel="What to compare" />
        <Pills options={RANGES} value={range} onChange={(v) => setRange(v as BoardRange)} layoutId="perch-range" ariaLabel="Time range" />
      </div>
      <div className="mt-4" aria-live="polite" aria-busy={loading}>
        {loading && <Skeleton rows={5} />}
        {error && !data && <LoadFailed text={describe(error, 'load the leaderboard')} onRetry={reload} />}
        {data && <BoardList board={data} />}
      </div>
    </Panel>
  );
}
