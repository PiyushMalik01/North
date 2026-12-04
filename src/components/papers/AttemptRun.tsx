'use client';

import { useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { Panel } from '@/components/app/ui/Panel';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants';
import { isAnswered, unansweredCount, type Clock } from '@/lib/papers/logic';
import type { Attempt } from '@/lib/papers/client';
import type { usePaperAttempt } from '@/lib/papers/usePaperAttempt';
import { Countdown } from './Countdown';
import { QuestionField } from './QuestionField';
import { BUTTON_PRIMARY, BUTTON_QUIET, BackLink, Notice, sourceLabel } from './parts';

type Run = ReturnType<typeof usePaperAttempt>;

const SAVE_TEXT = {
  saved: 'Saved',
  saving: 'Saving...',
  dirty: 'Unsaved changes',
  retrying: 'Not saved, retrying',
  failed: 'Not saved',
} as const;

function jump(id: string) {
  const el = document.getElementById(`q-${id}`);
  el?.scrollIntoView({ block: 'start' });
  el?.focus({ preventScroll: true });
}

export function AttemptRun({ run, attempt, clock }: { run: Run; attempt: Attempt; clock: Clock }) {
  const [confirming, setConfirming] = useState(false);
  const qs = attempt.paper.questions;
  const open = unansweredCount(qs, run.answers);
  const bad = run.saveState === 'retrying' || run.saveState === 'failed';

  return (
    <Page>
      <BackLink href={ROUTES.CHART_PYQS}>Leave to past papers (your answers are saved)</BackLink>
      <div className="sticky top-0 z-20 -mx-1 mb-4 bg-[var(--canvas)] px-1 pb-2 pt-1">
        <Panel radius={18} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Countdown clock={clock} onExpire={() => void run.submit(true)} />
            <span aria-live={bad ? 'polite' : 'off'} className={cn('text-[12.5px] font-bold', bad ? 'text-[var(--ink)] underline' : 'text-[var(--ink-2)]')}>
              {SAVE_TEXT[run.saveState]}
            </span>
            <button type="button" onClick={() => setConfirming(true)} disabled={run.submitting} className={BUTTON_PRIMARY}>
              {run.submitting ? 'Handing in...' : 'Hand in'}
            </button>
          </div>
          {confirming && !run.submitting && (
            <div role="group" aria-label="Confirm hand in" className="rounded-[14px] bg-[var(--panel-2)] p-3 text-[13px] text-[var(--ink)]">
              <p className="font-bold">
                {open === 0
                  ? 'You have answered every question.'
                  : `You have ${open} unanswered ${open === 1 ? 'question' : 'questions'}.`}
              </p>
              <p className="mt-0.5 text-[var(--ink-2)]">Once you hand in you cannot change your answers.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" autoFocus onClick={() => void run.submit()} className={BUTTON_PRIMARY}>
                  Hand in now
                </button>
                <button type="button" onClick={() => setConfirming(false)} className={BUTTON_QUIET}>
                  Keep working
                </button>
              </div>
            </div>
          )}
          {run.notice && <Notice text={run.notice.text} status={run.notice.status} />}
        </Panel>
      </div>
      <h1 className="break-words text-[22px] font-extrabold text-[var(--ink)]">{attempt.paper.title}</h1>
      <p className="mb-4 mt-1 text-[13px] text-[var(--ink-2)]">{sourceLabel(attempt.paper)}</p>
      <nav aria-label="Question index" className="mb-4 flex flex-wrap gap-2">
        {qs.map((q, i) => (
          <button
            key={q.id}
            type="button"
            onClick={() => jump(q.id)}
            aria-label={`Question ${i + 1}, ${isAnswered(q, run.answers[q.id]) ? 'answered' : 'not answered'}`}
            className={cn(
              'h-11 min-w-11 rounded-full border px-3 text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
              isAnswered(q, run.answers[q.id])
                ? 'border-transparent bg-[var(--active)] text-[var(--active-fg)]'
                : 'border-[var(--line-2)] bg-[var(--panel)] text-[var(--ink)]'
            )}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <fieldset disabled={run.submitting} className="min-w-0 border-0 p-0">
      <ol aria-label="Questions" className="flex flex-col gap-3.5">
        {qs.map((q, i) => (
          <QuestionField
            key={q.id}
            q={q}
            n={i + 1}
            value={run.answers[q.id]}
            onChange={(v, now) => run.edit(q.id, v, now)}
            onBlur={() => void run.flush()}
          />
        ))}
      </ol>
      </fieldset>
    </Page>
  );
}
