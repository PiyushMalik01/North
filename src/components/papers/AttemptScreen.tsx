'use client';

import { useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { ROUTES } from '@/constants';
import { attemptStep } from '@/lib/papers/logic';
import { usePaperAttempt } from '@/lib/papers/usePaperAttempt';
import { AttemptRun } from './AttemptRun';
import { MarkStep } from './MarkStep';
import { ReviewStep } from './ReviewStep';
import { BackLink, LoadFailed, Skeleton } from './parts';

/** Picks the right step from what the server says. Mounted with key={id}, so a new attempt starts clean. */
export default function AttemptScreen({ id }: { id: string }) {
  const run = usePaperAttempt(id);
  const [view, setView] = useState<'auto' | 'mark' | 'review'>('auto');
  const { attempt, clock } = run;

  if (run.loadError)
    return (
      <Page>
        <LoadFailed message={run.loadError.text} status={run.loadError.status} onRetry={() => void run.reload()} />
        <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
      </Page>
    );
  if (!attempt || !clock) return <Page><Skeleton /></Page>;

  const note = run.closedNote && (
    <p role="status" className="mb-3 text-[13px] font-bold text-[var(--ink)]">
      This attempt was already handed in. Text typed after the last save was not kept.
    </p>
  );
  const step = view === 'auto' ? attemptStep(attempt) : attempt.status === 'IN_PROGRESS' ? 'run' : view;
  if (step === 'run') return <AttemptRun run={run} attempt={attempt} clock={clock} />;
  if (step === 'mark')
    return (
      <>
      {note}
      <MarkStep
        attempt={attempt}
        onDone={(a) => {
          run.adopt(a);
          run.dismissClosedNote();
          setView('review');
        }}
        onSkip={() => {
          run.dismissClosedNote();
          setView('review');
        }}
      />
      </>
    );
  return (
    <>
      {note}
      <ReviewStep attempt={attempt} onMark={() => { run.dismissClosedNote(); setView('mark'); }} />
    </>
  );
}
