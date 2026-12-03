'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

export const PRIMARY = cn(
  'min-h-11 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] aria-disabled:opacity-50',
  FOCUS
);

export const SECONDARY = cn(
  'min-h-11 rounded-full border border-[var(--line)] bg-[var(--panel-2)] px-5 text-[13px] font-bold text-[var(--ink)] aria-disabled:opacity-50',
  FOCUS
);

/** The card's question. Focus lands here so a keyboard learner starts at the top. */
export function CardTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} className="text-[17px] font-bold leading-snug text-[var(--ink)] outline-none">
      {children}
    </p>
  );
}

/** Code in a monospace block that scrolls sideways inside the card, never the page. */
export function CodeBlock({
  code,
  className,
  label,
  extra,
}: {
  code: string;
  className?: string;
  label?: string;
  /** Shown straight after the code, in the same block. */
  extra?: ReactNode;
}) {
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={label ?? 'Code'}
      className={cn(
        'mt-3 max-w-full overflow-x-auto rounded-[12px] border border-[var(--line)] bg-[var(--panel-2)] p-3 font-mono text-[12.5px] leading-[1.6] text-[var(--ink)]',
        FOCUS,
        className
      )}
    >
      <code>
        {code}
        {extra}
      </code>
    </pre>
  );
}

export function Explain({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-[13.5px] leading-[1.55] text-[var(--ink-2)]">{children}</p>;
}

interface OptionProps {
  index: number;
  label: string;
  picked: boolean;
  right?: boolean;
  wrong?: boolean;
  locked: boolean;
  onPick: () => void;
}

/** A numbered answer button, shared by the cards that pick one of a few options. */
export function OptionButton({ index, label, picked, right, wrong, locked, onPick }: OptionProps) {
  return (
    <button
      type="button"
      aria-disabled={locked}
      aria-pressed={picked}
      onClick={onPick}
      className={cn(
        'flex min-h-11 w-full items-start gap-3 rounded-[14px] border px-3.5 py-2.5 text-left text-[14px] text-[var(--ink)]',
        FOCUS,
        'border-[var(--line)] bg-[var(--panel-2)] not-aria-disabled:hover:border-[var(--active)]',
        picked && 'border-[var(--active)] ring-2 ring-[var(--active)]',
        right && 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]',
        wrong && 'opacity-70'
      )}
    >
      <span className="mt-px text-[12px] font-bold opacity-70">{index + 1}</span>
      <span className="min-w-0 break-words">{label}</span>
      {right && <span className="ml-auto text-[12px] font-bold">Right answer</span>}
      {wrong && <span className="ml-auto shrink-0 text-[12px] font-bold">Your pick</span>}
    </button>
  );
}

/** Reads a payload or reveal as its kind's type; null when it is missing or does not pass `ok`. */
export function read<T>(value: unknown, ok: (v: T) => boolean): T | null {
  const v = value as T | null;
  return v && typeof v === 'object' && ok(v) ? v : null;
}
