'use client';

import { useRef, useState } from 'react';
import type { BugHuntPayload, BugHuntReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { onControl, useCardKeys } from './hooks';
import { CardTitle, CodeBlock, Explain, FOCUS, read } from './parts';
import type { CardProps } from './types';

/** BUG_HUNT: numbered lines, each a button; pick the one with the bug. */
export function BugHuntCard({ payload, locked, reveal, onRespond }: CardProps) {
  const card = read<BugHuntPayload>(payload, (p) => Array.isArray(p.lines));
  const answer = read<BugHuntReveal>(reveal, (r) => typeof r.bugLine === 'number');
  const [picked, setPicked] = useState<number | null>(null);
  const [cursor, setCursor] = useState(-1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const count = card?.lines.length ?? 0;

  function pick(i: number) {
    if (locked || picked !== null || i < 0 || i >= count) return;
    setPicked(i);
    onRespond({ line: i });
  }
  function move(to: number) {
    const i = Math.max(0, Math.min(count - 1, to));
    setCursor(i);
    buttons.current[i]?.focus();
  }
  useCardKeys((e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const here = buttons.current.findIndex((b) => b === document.activeElement);
      move((here >= 0 ? here : cursor) + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && !onControl(e) && cursor >= 0) pick(cursor);
  });

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;
  const done = locked || picked !== null;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">One line has a bug. Pick it. Up and Down move, Enter picks.</p>
      <ol className="mt-3 flex flex-col gap-1.5">
        {card.lines.map((line, i) => {
          const bug = answer?.bugLine === i;
          return (
            <li key={i}>
              <button
                type="button"
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                aria-disabled={done}
                aria-pressed={picked === i}
                onClick={() => pick(i)}
                onFocus={() => setCursor(i)}
                className={cn(
                  'flex min-h-11 w-full min-w-0 items-center gap-3 rounded-[10px] border px-3 py-1.5 text-left font-mono text-[12.5px] text-[var(--ink)]',
                  FOCUS,
                  'border-[var(--line)] bg-[var(--panel-2)] not-aria-disabled:hover:border-[var(--active)]',
                  picked === i && 'border-[var(--active)] ring-2 ring-[var(--active)]',
                  bug && 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]',
                  answer && picked === i && !bug && 'line-through opacity-70'
                )}
              >
                <span className="w-5 shrink-0 text-right text-[11px] font-bold opacity-70">{i + 1}</span>
                <span className="min-w-0 flex-1 overflow-x-auto whitespace-pre">{line}</span>
                {bug && <span className="shrink-0 font-sans text-[12px] font-bold">Bug</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {answer && (
        <>
          <p className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">Line {answer.bugLine + 1}, fixed:</p>
          <CodeBlock code={answer.fixedLine} className="mt-1.5" label="The fixed line" />
          <Explain>{answer.explanation}</Explain>
        </>
      )}
    </div>
  );
}
