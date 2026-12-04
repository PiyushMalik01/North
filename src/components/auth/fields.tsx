import { cn } from '@/lib/utils';

/** The text input used on every public auth form. */
export const authInputClass = cn(
  'w-full h-10 px-3 rounded-lg text-sm',
  'bg-[var(--surface-1)] border border-[var(--border-color)]',
  'text-[var(--text-primary)] placeholder:text-[var(--text-muted)]',
  'focus:outline-none focus:border-[var(--accent)]/50 focus:ring-1 focus:ring-[var(--accent)]/20',
  'transition-colors duration-150'
);

/** The primary button on every public auth form. */
export const authSubmitClass = cn(
  'w-full h-10 rounded-lg text-sm font-medium mt-2',
  'bg-[var(--accent)] text-[var(--accent-fg)]',
  'hover:bg-[var(--accent-hover)]',
  'transition-all duration-150 active:translate-y-px',
  'flex items-center justify-center group',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40',
  'disabled:opacity-60 disabled:pointer-events-none'
);

export function FieldBlock({
  label,
  htmlFor,
  trailing,
  children,
}: {
  label: string;
  htmlFor: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={htmlFor} className="text-xs font-medium text-[var(--text-secondary)] tracking-[0.02em]">
          {label}
        </label>
        {trailing}
      </div>
      {children}
    </div>
  );
}
