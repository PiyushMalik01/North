import { cn } from '@/lib/utils';

export const inputClass = cn(
  'w-full rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-sm',
  'text-[var(--ink)] placeholder:text-[var(--ink-3)]',
  'outline-none transition-colors focus:border-[var(--active)]/60'
);

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-[var(--ink-2)]">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="text-[11px] text-[var(--ink-3)]">
          {hint}
        </p>
      )}
    </div>
  );
}
