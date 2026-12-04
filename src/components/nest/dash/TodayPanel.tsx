'use client';

import Link from 'next/link';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { useToday } from '@/components/play/useToday';
import { DimLink } from '@/components/play/DimLink';
import type { PlayToday } from '@/lib/play/types';

const LINK =
  'flex items-baseline justify-between gap-3 rounded-[14px] sm:block bg-[var(--panel-2)] p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

function stackLine(stack: PlayToday['stack']): string {
  if (!stack) return 'Start';
  if (stack.finished) return 'Done';
  return `${stack.answered} of ${stack.total}`;
}

function oneShotLine({ state, tries }: PlayToday['oneShot']): string {
  if (state === 'new') return 'not played';
  if (state === 'solved') return `solved in ${tries}`;
  if (state === 'failed') return 'missed';
  return `${tries} ${tries === 1 ? 'guess' : 'guesses'} used`;
}

/** Today's practice at a glance. A dash, never a zero, until the numbers have loaded. */
export function TodayPanel() {
  const { today, failed, retry } = useToday();
  const cells = [
    { label: 'Stack', value: today ? stackLine(today.stack) : '-' },
    { label: 'Echoes due', value: today ? String(today.echoesDue) : '-' },
    {
      label: 'Practice XP',
      value: today ? `${today.practiceXp.earned} of ${today.practiceXp.cap}` : '-',
    },
  ];

  return (
    <Panel className="mt-4">
      <PanelTitle>Today&apos;s practice</PanelTitle>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {cells.map((c) => (
          <Link key={c.label} href={ROUTES.SPARK_STACK} className={LINK}>
            <span className="block text-[11.5px] font-semibold text-[var(--ink-2)]">{c.label}</span>
            <span className="block text-[17px] font-extrabold text-[var(--ink)]">{c.value}</span>
          </Link>
        ))}
      </div>
      <Link href={ROUTES.SPARK_DAILY} className={`${LINK} mt-2.5`}>
        <span className="block text-[11.5px] font-semibold text-[var(--ink-2)]">Today&apos;s One-Shot:</span>{' '}
        <span className="block text-[17px] font-extrabold text-[var(--ink)]">{today ? oneShotLine(today.oneShot) : '-'}</span>
      </Link>
      {/* No state here: reading the bug makes the learner's card, which a dashboard load must not do. */}
      <Link href={ROUTES.SPARK_BUG} className={`${LINK} mt-2.5`}>
        <span className="block text-[11.5px] font-semibold text-[var(--ink-2)]">Today&apos;s bug:</span>{' '}
        <span className="block text-[17px] font-extrabold text-[var(--ink)]">one try</span>
      </Link>
      {today && <DimLink count={today.dim.length} className="mt-2.5" />}
      {failed && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-semibold text-[var(--ink)]">Could not load today&apos;s practice.</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-full bg-[var(--active)] px-4 py-2 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
          >
            Try again
          </button>
        </div>
      )}
    </Panel>
  );
}
