import { cn } from '@/lib/utils';

/** One input look for every flare form: 40 px tall, token colours, a visible focus ring. */
export const FIELD =
  'min-h-10 w-full rounded-[12px] border border-[var(--line-2)] bg-[var(--panel)] px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-3)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ink)] disabled:opacity-60';

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1.5 text-[12px] font-bold text-[var(--ink)]', className)}>
      {label}
      {children}
      {hint && <span className="text-[11.5px] font-medium text-[var(--ink-3)]">{hint}</span>}
    </label>
  );
}
