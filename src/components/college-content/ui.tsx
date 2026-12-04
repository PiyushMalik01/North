'use client';

import { cn } from '@/lib/utils';

/** Form pieces for the staff screens, on the app tokens (the kit has no inputs). */
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';
export const inputCls = cn(
  'min-h-11 w-full min-w-0 rounded-[14px] border border-[var(--line-2)] bg-[var(--panel)] px-3 py-2 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-3)] disabled:opacity-60',
  FOCUS,
);
const BTN = cn('inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-bold transition-opacity disabled:cursor-not-allowed disabled:opacity-50', FOCUS);
export const btnPrimary = cn(BTN, 'bg-[var(--active)] text-[var(--active-fg)]');
export const btnQuiet = cn(BTN, 'border border-[var(--line-2)] bg-transparent text-[var(--ink)]');

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-[12.5px] font-bold text-[var(--ink)]">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-[12px] leading-[1.5] text-[var(--ink-2)]">{hint}</p>}
    </div>
  );
}

/** An on/off switch with a visible label. */
export function Toggle({ id, label, checked, disabled, onChange }: { id: string; label: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <button
        id={id} type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-l`} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full border border-[var(--line-2)] transition-colors disabled:opacity-50', checked ? 'bg-[var(--active)]' : 'bg-[var(--panel-2)]', FOCUS)}
      >
        <span className={cn('absolute top-0.5 size-5 rounded-full bg-[var(--panel)] transition-all', checked ? 'left-6' : 'left-0.5')} />
      </button>
      <span id={`${id}-l`} className="text-[13px] font-bold text-[var(--ink)]">{label}</span>
    </div>
  );
}
