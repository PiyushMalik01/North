'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { SwipeSortPayload, SwipeSortReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCalm, useCardKeys } from './hooks';
import { CardTitle, CodeBlock, PRIMARY, read } from './parts';
import type { CardProps } from './types';

// A long line wraps: sideways scrolling would fight the swipe.
const WRAP = 'overflow-x-hidden whitespace-pre-wrap break-all';

/** Far enough to count as a swipe, in pixels. */
const SWIPE_PX = 70;

/** SWIPE_SORT: one line at a time. Right is valid code, left is an error. */
export function SwipeSortCard({ payload, calm, locked, reveal, onRespond }: CardProps) {
  const still = useCalm(calm);
  const card = read<SwipeSortPayload>(payload, (p) => Array.isArray(p.lines));
  const answer = read<SwipeSortReveal>(reveal, (r) => Array.isArray(r.lines));
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<Record<string, boolean>>({});
  const sent = useRef(false);
  const [shut, setShut] = useState(false);
  const start = useRef<number | null>(null);
  const el = useRef<HTMLDivElement>(null);

  function say(valid: boolean) {
    const line = card?.lines[at];
    if (!card || !line || locked || sent.current) return;
    const next = { ...said, [line.id]: valid };
    setSaid(next);
    if (at + 1 >= card.lines.length) {
      sent.current = true;
      setShut(true);
      onRespond({ valid: next });
    } else setAt(at + 1);
  }
  useCardKeys((e) => {
    if (e.key === 'ArrowRight') say(true);
    else if (e.key === 'ArrowLeft') say(false);
    else return;
    e.preventDefault();
  });

  // The drag moves the card by writing its transform directly: a value per pointer move, never a render.
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (start.current === null || !el.current) return;
    const dx = e.clientX - start.current;
    el.current.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`;
  }
  function drop(e: PointerEvent<HTMLDivElement>) {
    if (start.current === null) return;
    const dx = e.clientX - start.current;
    start.current = null;
    if (el.current) el.current.style.transform = '';
    if (Math.abs(dx) >= SWIPE_PX) say(dx > 0);
  }

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;
  const line = card.lines[at];
  const busy = locked || shut;

  return (
    <div>
      <CardTitle>Valid or error?</CardTitle>
      {!answer && line && (
        <>
          <p className="mt-1 text-[13px] text-[var(--ink-2)]">
            Line {at + 1} of {card.lines.length}.{' '}
            {still ? 'Use the buttons or the arrow keys.' : 'Swipe right for valid, left for an error, or use the buttons.'}
          </p>
          <div
            ref={el}
            key={line.id}
            onPointerDown={(e) => {
              if (still || busy) return;
              start.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={drag}
            onPointerUp={drop}
            onPointerCancel={() => {
              start.current = null;
              if (el.current) el.current.style.transform = '';
            }}
            className={cn('mt-3 touch-pan-y select-none', !still && 'cursor-grab')}
          >
            <CodeBlock code={line.code} label={`Line ${at + 1}`} className={WRAP} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" aria-disabled={busy} onClick={() => say(false)} className={cn(PRIMARY, 'flex items-center justify-center gap-2')}>
              <ArrowLeft size={16} aria-hidden /> Error
            </button>
            <button type="button" aria-disabled={busy} onClick={() => say(true)} className={cn(PRIMARY, 'flex items-center justify-center gap-2')}>
              Valid <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </>
      )}
      {!answer && busy && <p role="status" className="mt-3 text-[13px] text-[var(--ink-2)]">Checking...</p>}
      {answer && (
        <ol className="mt-3 flex flex-col gap-3">
          {answer.lines.map((l, i) => {
            const mine = said[l.id];
            return (
              <li key={l.id}>
                <CodeBlock code={card.lines.find((c) => c.id === l.id)?.code ?? ''} label={`Line ${i + 1}`} className={cn(WRAP, 'mt-0')} />
                <p className="mt-1.5 text-[13px] text-[var(--ink-2)]">
                  <span className="font-bold text-[var(--ink)]">{l.valid ? 'Valid' : 'Error'}.</span>{' '}
                  {mine === undefined ? 'You did not answer this line. ' : mine === l.valid ? 'You got it. ' : 'You said the opposite. '}
                  {l.why}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
