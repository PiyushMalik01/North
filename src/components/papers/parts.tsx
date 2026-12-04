import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants';
import type { PaperRow } from '@/lib/papers/client';

/** A practice paper is never presented as a real exam. */
export function sourceLabel(p: Pick<PaperRow, 'source' | 'year' | 'term'>): string {
  if (p.source === 'NORTH_PRACTICE') return 'North practice paper';
  const when = [p.year, p.term].filter(Boolean).join(' ');
  return when ? `College exam, ${when}` : 'College exam';
}

export const BUTTON =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-bold transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)] disabled:pointer-events-none disabled:opacity-50';
export const BUTTON_PRIMARY = cn(BUTTON, 'bg-[var(--active)] text-[var(--active-fg)]');
export const BUTTON_QUIET = cn(
  BUTTON,
  'border border-[var(--line-2)] bg-[var(--panel)] text-[var(--ink)]'
);

/** Prompts, options and explanations are plain text that may hold code and line breaks. */
export function PlainText({ children, className }: { children: string; className?: string }) {
  return <p className={cn('whitespace-pre-wrap break-words', className)}>{children}</p>;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('h-48 animate-pulse rounded-[24px] bg-[var(--panel-2)]', className)}
      aria-busy="true"
      aria-label="Loading"
    />
  );
}

export function LoadFailed({
  message,
  status,
  onRetry,
}: {
  message: string;
  status?: number;
  onRetry: () => void;
}) {
  return (
    <EmptyState
      icon={FileQuestion}
      title="This did not load"
      body={message}
      action={status === 401 ? { label: 'Sign in', href: ROUTES.LOGIN } : { label: 'Try again', onClick: onRetry }}
    />
  );
}

/** A message under a button. A 401 gets a sign-in link, since retrying cannot help. */
export function Notice({ text, status, className }: { text: string; status?: number; className?: string }) {
  return (
    <p role="alert" className={cn('text-[13px] font-semibold text-[var(--ink)]', className)}>
      {text}{' '}
      {status === 401 && (
        <Link href={ROUTES.LOGIN} className="font-bold underline underline-offset-2">
          Sign in
        </Link>
      )}
    </p>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center text-[13px] font-bold text-[var(--ink-2)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[var(--active)] print:hidden"
    >
      {children}
    </Link>
  );
}
