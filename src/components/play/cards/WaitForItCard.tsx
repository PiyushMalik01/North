'use client';

import { useState } from 'react';
import type { WaitForItPayload, WaitForItReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCalm, useCardKeys, useInterval } from './hooks';
import { CardTitle, CodeBlock, Explain, PRIMARY, read } from './parts';
import type { CardProps } from './types';

const TICK_MS = 40;
/** The whole code types in about this long, whatever its length. */
const TYPING_MS = 2400;

/** WAIT_FOR_IT: the code types itself out, then you say whether it breaks. */
export function WaitForItCard({ payload, calm, locked, reveal, onRespond }: CardProps) {
  const still = useCalm(calm);
  const card = read<WaitForItPayload>(payload, (p) => typeof p.code === 'string');
  const answer = read<WaitForItReveal>(reveal, (r) => typeof r.rest === 'string');
  const [typed, setTyped] = useState(0);
  const [sent, setSent] = useState(false);
  const total = card?.code.length ?? 0;
  const done = still || typed >= total;
  const step = Math.max(1, Math.ceil(total / (TYPING_MS / TICK_MS)));
  useInterval(() => setTyped((n) => Math.min(total, n + step)), TICK_MS, !done);

  function say(breaks: boolean) {
    if (!done || locked || sent) return;
    setSent(true);
    onRespond({ breaks });
  }
  useCardKeys((e) => {
    const k = e.key.toLowerCase();
    if (k === 'b') say(true);
    else if (k === 'f') say(false);
  });

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;
  const shown = done ? card.code : card.code.slice(0, typed);

  return (
    <div>
      <CardTitle>Does this break?</CardTitle>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">
        {done ? 'Say what happens when the rest runs.' : 'The code is typing itself out.'}
      </p>
      <CodeBlock
        code={shown}
        extra={answer && <span className="rounded-[4px] bg-[var(--active)] text-[var(--active-fg)]">{answer.rest}</span>}
      />
      {!answer && (
        <div className={cn('mt-4 flex flex-wrap gap-2', !done && 'invisible')} role="group" aria-label="Your call">
          <button type="button" aria-disabled={!done || locked || sent} onClick={() => say(true)} className={PRIMARY}>
            Breaks here (B)
          </button>
          <button type="button" aria-disabled={!done || locked || sent} onClick={() => say(false)} className={PRIMARY}>
            Fine (F)
          </button>
        </div>
      )}
      {answer && (
        <>
          <p className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">
            {answer.breaks ? 'It throws:' : 'It prints:'}
          </p>
          <CodeBlock code={answer.result} className="mt-1.5" label="Result" />
          <Explain>{answer.explanation}</Explain>
        </>
      )}
    </div>
  );
}
