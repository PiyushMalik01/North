'use client';

import { cn } from '@/lib/utils';

/** A labelled on/off switch row for settings panels. */
export function SwitchRow({
  label,
  hint,
  on,
  disabled,
  onFlip,
}: {
  label: string;
  hint: string;
  on: boolean;
  disabled?: boolean;
  onFlip: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm text-[var(--ink)]">{label}</p>
        <p className="mt-0.5 text-[11px] text-[var(--ink-2)]">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={onFlip}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
          on ? 'bg-[var(--active)]' : 'bg-[color-mix(in_srgb,var(--ink-3)_35%,transparent)]'
        )}
      >
        <span
          className={cn(
            'absolute left-0 top-1 h-4 w-4 rounded-full bg-[var(--active-fg)] transition-transform',
            on ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  );
}
