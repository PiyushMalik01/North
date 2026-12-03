'use client';

import { useCallback, useRef, useState } from 'react';
import type { EventLoopPayload, EventLoopReveal } from '@/lib/play/types';
import { useCalm } from './hooks';
import { CallList, FallingCalls, LANES, type Lanes } from './eventLoopParts';
import { CardTitle, CodeBlock, Explain, read } from './parts';
import type { CardProps } from './types';

const laneName = (id: string | undefined) => LANES.find((l) => l.id === id)?.label ?? 'no answer';

/** EVENT_LOOP: sort each call into sync, microtask or macrotask. */
export function EventLoopCard({ payload, calm, locked, reveal, onRespond }: CardProps) {
  const still = useCalm(calm);
  const card = read<EventLoopPayload>(payload, (p) => Array.isArray(p.calls));
  const answer = read<EventLoopReveal>(reveal, (r) => Array.isArray(r.logOrder));
  const [mine, setMine] = useState<Lanes>({});
  const sent = useRef(false);

  // Only the calls the learner answered go in; the server counts the rest as wrong.
  const send = useCallback(
    (lanes: Lanes) => {
      if (sent.current) return;
      sent.current = true;
      setMine(lanes);
      onRespond({ lanes });
    },
    [onRespond]
  );

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;
  const Mode = still ? CallList : FallingCalls;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <CodeBlock code={card.code} />
      {!answer && <Mode calls={card.calls} locked={locked} onDone={send} />}
      {!answer && locked && <p role="status" className="mt-3 text-[13px] text-[var(--ink-2)]">Checking...</p>}
      {answer && (
        <>
          <ul className="mt-3 flex flex-col gap-1.5">
            {card.calls.map((c) => (
              <li key={c.id} className="rounded-[10px] border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--ink)]">
                <span className="break-words font-mono font-bold">{c.label}</span>
                <span className="block text-[var(--ink-2)]">
                  {laneName(answer.lanes[c.id])}.{' '}
                  {mine[c.id] === answer.lanes[c.id] ? 'You got it.' : `You said ${laneName(mine[c.id])}.`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">The log prints, in order:</p>
          <CodeBlock code={answer.logOrder.join('\n')} className="mt-1.5" label="Log order" />
          <Explain>{answer.explanation}</Explain>
        </>
      )}
    </div>
  );
}
