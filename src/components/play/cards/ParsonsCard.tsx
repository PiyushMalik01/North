'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ParsonsPayload, ParsonsReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { CardTitle, CodeBlock, Explain, FOCUS, PRIMARY, SECONDARY, read } from './parts';
import type { CardProps } from './types';

const LINE = 'min-w-0 flex-1 overflow-x-auto whitespace-pre text-left font-mono text-[12.5px]';

/** Moves `id` one place up (-1) or down (+1) in `order`. */
export function moved(order: string[], id: string, by: -1 | 1): string[] {
  const from = order.indexOf(id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= order.length) return order;
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** PARSONS: tap lines into the answer, in order. Tap one in the answer to take it back. */
export function ParsonsCard({ payload, locked, reveal, onRespond }: CardProps) {
  const card = read<ParsonsPayload>(payload, (p) => Array.isArray(p.lines) && typeof p.use === 'number');
  const [placed, setPlaced] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const refocus = useRef<string | null>(null);
  // A tapped line leaves its list, so focus moves to the list it joined: a keyboard learner keeps their place.
  useEffect(() => {
    if (refocus.current) root.current?.querySelector<HTMLElement>(refocus.current)?.focus();
    refocus.current = null;
  }, [placed]);
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  const text = new Map(card.lines.map((l) => [l.id, l.text]));
  const shut = locked || sent;
  const hit = read<Extract<ParsonsReveal, { solution: string[] }>>(reveal, (r) => Array.isArray(r.solution));
  const miss = read<Extract<ParsonsReveal, { firstWrong: number }>>(reveal, (r) => typeof r.firstWrong === 'number');
  const full = placed.length === card.use;

  const add = (id: string) => {
    if (shut || placed.length >= card.use) return;
    refocus.current = placed.length + 1 === card.use ? '[data-submit]' : '[aria-label="Lines to place"] button';
    setPlaced([...placed, id]);
  };
  const drop = (id: string) => {
    if (shut) return;
    refocus.current = '[aria-label="Your answer"] button, [aria-label="Lines to place"] button';
    setPlaced(placed.filter((p) => p !== id));
  };
  function submit() {
    if (shut || !full) return;
    setSent(true);
    onRespond({ order: placed });
  }

  return (
    <div ref={root}>
      <CardTitle>{card.title}</CardTitle>
      <p className="mt-1 text-[14px] text-[var(--ink)]">{card.prompt}</p>
      <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">
        Use {card.use} of these {card.lines.length} lines. One does not belong.
      </p>

      <h3 className="mt-4 text-[12.5px] font-bold text-[var(--ink-2)]">Your answer ({placed.length} of {card.use})</h3>
      <ol aria-label="Your answer" className="mt-1.5 flex min-h-11 flex-col gap-1.5 rounded-[12px] border border-dashed border-[var(--line)] p-1.5">
        {placed.length === 0 && <li className="px-2 py-2 text-[12.5px] text-[var(--ink-2)]">Tap lines below to place them here.</li>}
        {placed.map((id, i) => (
          <li key={id} className="flex items-center gap-1.5">
            <button
              type="button"
              aria-disabled={shut}
              aria-label={`Take back line ${i + 1}: ${text.get(id)}`}
              onClick={() => drop(id)}
              className={cn(
                'flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-[10px] border bg-[var(--panel-2)] px-2.5 text-[var(--ink)]',
                FOCUS,
                miss?.firstWrong === i ? 'border-[var(--ink)] ring-2 ring-[var(--ink)]' : 'border-[var(--line)]'
              )}
            >
              <span className="w-4 shrink-0 text-[11px] font-bold opacity-70">{i + 1}</span>
              <span className={LINE}>{text.get(id)}</span>
              {miss?.firstWrong === i && <span className="shrink-0 text-[12px] font-bold">Not here</span>}
            </button>
            {!shut && (
              <span className="flex shrink-0 gap-1">
                <button type="button" aria-label={`Move line ${i + 1} up`} onClick={() => setPlaced(moved(placed, id, -1))} className={cn(SECONDARY, 'flex min-h-11 w-11 items-center justify-center px-0')}>
                  <ArrowUp size={16} aria-hidden />
                </button>
                <button type="button" aria-label={`Move line ${i + 1} down`} onClick={() => setPlaced(moved(placed, id, 1))} className={cn(SECONDARY, 'flex min-h-11 w-11 items-center justify-center px-0')}>
                  <ArrowDown size={16} aria-hidden />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>

      {!shut && (
        <>
          <h3 className="mt-4 text-[12.5px] font-bold text-[var(--ink-2)]">Lines</h3>
          <ul aria-label="Lines to place" className="mt-1.5 flex flex-col gap-1.5">
            {card.lines.filter((l) => !placed.includes(l.id)).map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  aria-disabled={full}
                  onClick={() => add(l.id)}
                  className={cn('flex min-h-11 w-full min-w-0 items-center rounded-[10px] border border-[var(--line)] bg-[var(--panel-2)] px-2.5 text-[var(--ink)] not-aria-disabled:hover:border-[var(--active)]', FOCUS)}
                >
                  <span className={LINE}>{l.text}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" data-submit aria-disabled={!full} onClick={submit} className={cn(PRIMARY, 'mt-4')}>
            Check my order
          </button>
        </>
      )}

      {miss && <Explain>Not right yet. The first line that is out of place is marked.</Explain>}
      {hit && (
        <>
          <p className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">The solution:</p>
          <CodeBlock code={hit.solution.join('\n')} className="mt-1.5" label="The solution" />
          <Explain>{hit.explanation}</Explain>
        </>
      )}
    </div>
  );
}
