'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ROUTES } from '@/constants';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { BUTTON } from '@/components/play/PromptBody';
import { describeError, type PlayError } from '@/components/play/api';
import type { RankedState } from '@/lib/play/ranked';

interface Props {
  ranked: RankedState;
  onStart: (predicted: number) => void;
  starting: boolean;
  error: PlayError | null;
}

const SECONDARY =
  'mt-3 min-h-11 rounded-full border border-[var(--line)] bg-[var(--panel-2)] px-5 text-[13px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

/** Before the start: what a set is, the tier, and the prediction. No question is named or hinted at. */
export function RankedOpen({ ranked, onStart, starting, error }: Props) {
  const id = useId();
  const [predicted, setPredicted] = useState(50);
  const [confirming, setConfirming] = useState(false);
  const confirm = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirming) confirm.current?.focus();
  }, [confirming]);
  const fault = error ? describeError(error, 'rankedStart') : null;

  return (
    <Panel>
      <PanelTitle className="text-[var(--ink)]">This week&apos;s Ranked Set</PanelTitle>
      <ul className="mt-2 list-disc pl-5 text-[13.5px] leading-[1.6] text-[var(--ink-2)]">
        <li>Ten questions from your own skills.</li>
        <li>One attempt this week.</li>
        <li>No XP: it moves your rank, not your points.</li>
      </ul>
      <p className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">
        Your tier: {ranked.tier}. Your rating: {ranked.rating}.
      </p>

      <h3 className="mt-5 text-[15px] font-bold text-[var(--ink)]">Call your shot</h3>
      <label htmlFor={id} className="mt-1 block text-[13px] text-[var(--ink-2)]">
        How many points out of 100 will you score? Each right answer is 10 points.
      </label>
      <div className="mt-3 flex items-center gap-4">
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={10}
          value={predicted}
          disabled={starting}
          onChange={(e) => setPredicted(Number(e.target.value))}
          className="min-h-11 min-w-0 flex-1 accent-[var(--active)]"
        />
        <output htmlFor={id} className="w-12 shrink-0 text-right text-[22px] font-extrabold tabular-nums text-[var(--ink)]">
          {predicted}
        </output>
      </div>

      {!confirming ? (
        <button type="button" onClick={() => setConfirming(true)} className={BUTTON}>
          Start the set
        </button>
      ) : (
        <div role="group" aria-label="Confirm your prediction" className="mt-4 rounded-[14px] bg-[var(--panel-2)] p-4">
          <p className="text-[13.5px] font-semibold text-[var(--ink)]">
            You are calling {predicted}. The prediction cannot be changed and the set cannot be restarted.
          </p>
          <div className="flex flex-wrap gap-x-3">
            <button
              type="button"
              ref={confirm}
              aria-disabled={starting}
              onClick={() => !starting && onStart(predicted)}
              className={BUTTON}
            >
              {starting ? 'Starting...' : `Yes, call ${predicted} and start`}
            </button>
            <button type="button" disabled={starting} onClick={() => setConfirming(false)} className={SECONDARY}>
              Go back
            </button>
          </div>
        </div>
      )}
      {fault && (
        <div role="alert" className="mt-3 text-[13px] font-semibold text-[var(--ink)]">
          <p>{fault.text}</p>
          {error?.status === 401 && (
            <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
          )}
        </div>
      )}
    </Panel>
  );
}
