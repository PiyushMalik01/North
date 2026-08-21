'use client';

import { cn } from '@/lib/utils';

/**
 * Every zone in the app is laid out the same way: one content column that
 * starts at the shell's left edge, plus an optional right rail for context.
 * That is the silhouette the dashboard established, so nothing else is allowed
 * to invent its own width, centring or padding.
 */
export function Page({
  rail,
  children,
  className,
}: {
  /** Contextual column shown to the right on wide screens, below on narrow. */
  rail?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3.5 pb-5 xl:flex-row', className)}>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      {rail && (
        <aside className="flex w-full shrink-0 flex-col gap-3.5 xl:w-[336px]">{rail}</aside>
      )}
    </div>
  );
}

/**
 * A titled block inside a page. One rhythm for every "Keep climbing" /
 * "Your courses" style band, with an optional link on the right.
 */
export function Section({
  title,
  hint,
  action,
  children,
  className,
}: {
  title: React.ReactNode;
  /** One plain sentence saying what this block is for. */
  hint?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('mt-7 first:mt-0', className)}>
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[var(--ink)]">{title}</h2>
          {hint && <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{hint}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** The small uppercase label used above groups and inside cards. */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]',
        className,
      )}
    >
      {children}
    </p>
  );
}
