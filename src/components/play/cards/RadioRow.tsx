'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** One radio choice, 44 px tall, with the card's own marks once the answer is revealed. */
export function RadioRow({
  name,
  checked,
  disabled,
  right,
  mine,
  onPick,
  children,
}: {
  name: string;
  checked: boolean;
  disabled: boolean;
  /** Revealed as the right choice. */
  right?: boolean;
  /** Revealed, and this is what the learner chose. */
  mine?: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--panel-2)] px-3.5 py-2.5 text-[14px] text-[var(--ink)]',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--active)]',
        checked && 'border-[var(--active)] ring-2 ring-[var(--active)]',
        right && 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]',
        disabled && 'cursor-default'
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onPick}
        className="mt-0.5 size-5 shrink-0 accent-[var(--active)]"
      />
      <span className="min-w-0 break-words">{children}</span>
      {(right || mine) && (
        <span className="ml-auto shrink-0 text-[12px] font-bold">
          {right ? 'Right answer' : 'Your pick'}
        </span>
      )}
    </label>
  );
}
