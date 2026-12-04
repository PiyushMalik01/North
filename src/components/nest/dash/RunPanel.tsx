'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Circle, Minus, type LucideIcon } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { playRequest } from '@/components/play/api';
import { cn } from '@/lib/utils';
import type { RunDTO, RunStepId, RunStepState } from '@/lib/play/run';

const LABEL: Record<RunStepId, string> = {
  echoes: 'Recall what is due',
  lesson: 'One lesson with its checkpoint',
  code: 'One coding rep',
  explain: 'Explain it in your own words',
};

const STATE: Record<RunStepState, { text: string; icon: LucideIcon }> = {
  done: { text: 'Done', icon: Check },
  todo: { text: 'To do', icon: Circle },
  skipped: { text: 'Not needed today', icon: Minus },
};

const SKIPPED: Partial<Record<RunStepId, string>> = {
  echoes: 'Nothing due today',
  lesson: 'Nothing to recommend today',
};

type Load = { status: 'loading' | 'failed' } | { status: 'ready'; run: RunDTO };

/** Today's run. Its own read, so the rest of the dashboard never waits for it or hides when it fails. */
export function RunPanel() {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    playRequest<RunDTO>('/api/play/run')
      .then((run) => live && setLoad({ status: 'ready', run }))
      .catch(() => live && setLoad({ status: 'failed' }));
    return () => {
      live = false;
    };
  }, [tries]);

  const retry = useCallback(() => {
    setLoad({ status: 'loading' });
    setTries((n) => n + 1);
  }, []);

  return (
    <Panel as="section" className="mt-5">
      <PanelTitle className="text-[var(--ink)]">Today&apos;s run</PanelTitle>
      {load.status === 'loading' && (
        <div role="status" aria-label="Loading today's run" className="mt-3 flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded-[14px] bg-[var(--panel-2)] motion-safe:animate-pulse" />
          ))}
        </div>
      )}
      {load.status === 'failed' && (
        <div className="mt-2">
          <p role="alert" className="text-[13px] text-[var(--ink-2)]">Today&apos;s run did not load. The rest of your dashboard is fine.</p>
          <button
            type="button"
            onClick={retry}
            className="mt-2 min-h-11 rounded-full border border-[var(--line)] bg-[var(--panel-2)] px-5 text-[13px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
          >
            Try again
          </button>
        </div>
      )}
      {load.status === 'ready' && (
        <>
          <ol className="mt-3 flex flex-col gap-2">
            {load.run.steps.map((step) => {
              const { text: base, icon: Icon } = STATE[step.state];
              const text = step.state === 'skipped' ? (SKIPPED[step.id] ?? base) : base;
              const next = load.run.next === step.id;
              return (
                <li key={step.id}>
                  <Link
                    href={step.href}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-[16px] px-3.5 py-2 text-[13.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
                      next ? 'bg-[var(--panel-2)] font-bold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]' : 'font-semibold text-[var(--ink-2)]'
                    )}
                  >
                    <Icon size={16} aria-hidden className="shrink-0" />
                    <span className="min-w-0 flex-1">{LABEL[step.id]}</span>
                    {next && <Chip variant="solid">Next</Chip>}
                    <span className="shrink-0 text-[12px]">{text}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">Runs this week: {load.run.runsThisWeek}</p>
        </>
      )}
      <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
        {load.status === 'ready' && load.run.steps.filter((x) => x.state !== 'skipped').length < 3
          ? 'Fewer than three steps are open today, so today does not count as a run.'
          : "Finish three of the four steps to complete today's run. Each step counts from work you do anywhere in North."}
      </p>
    </Panel>
  );
}
