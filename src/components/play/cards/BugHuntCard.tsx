'use client';

import { useRef, useState } from 'react';
import type { BugHuntPayload, BugHuntReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCardKeys } from './hooks';
import { CardTitle, CodeBlock, Explain, FOCUS, read } from './parts';
import type { CardProps } from './types';

/** BUG_HUNT: numbered lines, each a button; pick the one with the bug. */
export function BugHuntCard({ payload, locked, reveal, onRespond }: CardProps) {
  const card = read<BugHuntPayload>(payload, (p) => Array.isArray(p.lines));
  const answer = read<BugHuntReveal>(reveal, (r) => typeof r.bugLine === 'number');
  const [picked, setPicked] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const count = card?.lines.length ?? 0;
  const done = locked || picked !== null;

  function pick(i: number) {
    if (done || i < 0 || i >= count) return;
    setPicked(i);
    onRespond({ line: i });
  }
  // Up and Down move between the lines, only while focus is on one of them and the card is live.
  // Enter is the focused line's own click.
  useCardKeys((e) => {
    if (done || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const here = buttons.current.findIndex((b) => b === document.activeElement);
    if (here < 0) return;
    e.preventDefault();
    buttons.current[Math.max(0, Math.min(count - 1, here + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  });

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <p className="mt-1 text-[13px] text-[var(--ink-2)]">One line has a bug. Pick it. Tab into the lines, then Up and Down move and Enter picks.</p>
      <ol className="mt-3 flex flex-col gap-1.5">
        {card.lines.map((line, i) => {
          const bug = answer?.bugLine === i;
          const wrong = !!answer && picked === i && !bug;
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
                className={cn(
                  'flex min-h-11 w-full min-w-0 items-center gap-3 rounded-[10px] border px-3 py-1.5 text-left font-mono text-[12.5px] text-[var(--ink)]',
                  FOCUS,
                  'border-[var(--line)] bg-[var(--panel-2)] not-aria-disabled:hover:border-[var(--active)]',
                  picked === i && 'border-[var(--active)] ring-2 ring-[var(--active)]',
                  bug && 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]',
                  wrong && 'opacity-70'
                )}
              >
                <span className="w-5 shrink-0 text-right text-[11px] font-bold opacity-70">{i + 1}</span>
                {/* Long lines wrap: a keyboard learner cannot scroll inside a button. */}
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-all">{line}</span>
                {bug && <span className="shrink-0 font-sans text-[12px] font-bold">Bug</span>}
                {wrong && <span className="shrink-0 font-sans text-[12px] font-bold">Your pick</span>}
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
