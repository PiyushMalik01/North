'use client';

import { useState } from 'react';
import type { BigOPayload, BigOReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCalm, useInterval } from './hooks';
import { PickOptions } from './PickOptions';
import { CardTitle, CodeBlock, Explain, SECONDARY, read } from './parts';
import type { CardProps } from './types';

const CELLS = 8;

/** The 8-cell array, lighting the cells each step touches. */
function Trace({ trace, calm }: { trace: number[][]; calm: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  // Calm: slower, plays once, and can be replayed. Otherwise it loops.
  useInterval(
    () => {
      if (step + 1 < trace.length) setStep(step + 1);
      else if (calm) setPlaying(false);
      else setStep(0);
    },
    calm ? 700 : 280,
    playing && trace.length > 0
  );
  const lit = trace[step] ?? [];
  return (
    <div className="mt-3">
      <div role="img" aria-label="An array of 8 cells, lit as the code touches them" className="grid grid-cols-8 gap-1.5">
        {Array.from({ length: CELLS }, (_, i) => (
          <div
            key={i}
            className={cn(
              'flex aspect-square items-center justify-center rounded-[8px] border text-[12px] font-bold',
              lit.includes(i)
                ? 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]'
                : 'border-[var(--line)] bg-[var(--panel-2)] text-[var(--ink-2)]'
            )}
          >
            {i}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3 text-[12.5px] text-[var(--ink-2)]">
        <span aria-hidden>Step {step + 1} of {trace.length}</span>
        {calm && !playing && (
          <button
            type="button"
            className={cn(SECONDARY, 'min-h-9 px-4 text-[12px]')}
            onClick={() => {
              setStep(0);
              setPlaying(true);
            }}
          >
            Replay
          </button>
        )}
      </div>
    </div>
  );
}

/** BIG_O: watch which cells the code touches, pick how the work grows. */
export function BigOCard({ payload, calm, locked, reveal, onRespond }: CardProps) {
  const slow = useCalm(calm);
  const card = read<BigOPayload>(payload, (p) => Array.isArray(p.trace) && Array.isArray(p.options));
  const answer = read<BigOReveal>(reveal, (r) => typeof r.answerIndex === 'number');
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <CodeBlock code={card.code} />
      <Trace trace={card.trace} calm={slow} />
      <PickOptions
        options={card.options}
        locked={locked}
        answerIndex={answer?.answerIndex}
        onPick={(choice) => onRespond({ choice })}
      />
      {answer && <Explain>{answer.explanation}</Explain>}
    </div>
  );
}
