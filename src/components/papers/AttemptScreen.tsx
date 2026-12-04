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
        <LoadFailed message={run.loadError} onRetry={() => void run.reload()} />
        <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
      </Page>
    );
  if (!attempt || !clock) return <Page><Skeleton /></Page>;

  const step = view === 'auto' ? attemptStep(attempt) : attempt.status === 'IN_PROGRESS' ? 'run' : view;
  if (step === 'run') return <AttemptRun run={run} attempt={attempt} clock={clock} />;
  if (step === 'mark')
    return (
      <MarkStep
        attempt={attempt}
        onDone={(a) => {
          run.adopt(a);
          setView('review');
        }}
        onSkip={() => setView('review')}
      />
    );
  return <ReviewStep attempt={attempt} onMark={() => setView('mark')} />;
}
