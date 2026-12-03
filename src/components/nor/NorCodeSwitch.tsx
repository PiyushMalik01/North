import { cn } from '@/lib/utils';

/** "Include my code": a real switch, operable with Space or Enter. */
export function NorCodeSwitch({
  on,
  truncated,
  onChange,
}: {
  on: boolean;
  /** The code is longer than what Nor is sent. */
  truncated: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-2">
      <button
        type="button"
        role="switch"
        id="nor-code-switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-muted)]',
          on ? 'bg-[var(--accent)]' : 'bg-[var(--border-hover)]'
        )}
      >
        <span
          className={cn(
            'absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-[var(--accent-fg)] transition-transform motion-reduce:transition-none',
            on && 'translate-x-4'
          )}
        />
      </button>
      <label htmlFor="nor-code-switch" className="text-[12px] font-semibold text-[var(--text-secondary)]">
        Include my code
      </label>
      {on && truncated && (
        <span className="basis-full pt-1 text-[11.5px] text-[var(--text-muted)]">
          Only the first 8000 characters are sent.
        </span>
      )}
    </div>
  );
}
