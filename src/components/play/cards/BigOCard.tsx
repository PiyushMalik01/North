'use client';

import { useState } from 'react';
import type { BigOPayload, BigOReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCalm, useInterval, useReducedMotion } from './hooks';
import { PickOptions } from './PickOptions';
import { CardTitle, CodeBlock, Explain, SECONDARY, read } from './parts';
import type { CardProps } from './types';

const CELLS = 8;

/** At most 3 steps a second, so nothing flashes. */
const STEP_MS = 340;
const CALM_STEP_MS = 700;

/** Reduced motion: the whole trace as one still picture, each cell with how often it is touched. */
function StillTrace({ trace }: { trace: number[][] }) {
  const touched = Array.from({ length: CELLS }, (_, i) => trace.filter((s) => s.includes(i)).length);
  const most = Math.max(1, ...touched);
  return (
    <div className="mt-3">
      <div role="img" aria-label={`An array of 8 cells and how many times the code touches each: ${touched.join(', ')}`} className="grid grid-cols-8 gap-1.5">
        {touched.map((n, i) => (
          <div
            key={i}
            className={cn(
              'flex aspect-square flex-col items-center justify-center rounded-[8px] border border-[var(--line)] text-[11px] font-bold',
              n === 0 ? 'bg-[var(--panel-2)] text-[var(--ink-2)]' : n * 2 > most ? 'bg-[var(--active)] text-[var(--active-fg)]' : 'bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--active)]'
            )}
          >
            <span>{i}</span>
            <span className="opacity-80">x{n}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-[var(--ink-2)]">How many times the code touches each cell, over {trace.length} steps.</p>
    </div>
  );
}

/** The 8-cell array, lighting the cells each step touches. */
function Trace({ trace, calm, locked }: { trace: number[][]; calm: boolean; locked: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  // Calm: slower, plays once, and can be replayed. Otherwise it loops.
  useInterval(
    () => {
      if (step + 1 < trace.length) setStep(step + 1);
      else if (calm) setPlaying(false);
      else setStep(0);
    },
    calm ? CALM_STEP_MS : STEP_MS,
    playing && !locked && trace.length > 0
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
            className={SECONDARY}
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
  const still = useReducedMotion();
  const card = read<BigOPayload>(payload, (p) => Array.isArray(p.trace) && Array.isArray(p.options));
  const answer = read<BigOReveal>(reveal, (r) => typeof r.answerIndex === 'number');
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <CodeBlock code={card.code} />
      {still ? <StillTrace trace={card.trace} /> : <Trace trace={card.trace} calm={slow} locked={locked} />}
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
