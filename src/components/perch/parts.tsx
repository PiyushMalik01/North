import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { cn } from '@/lib/utils';

export interface Person {
  id: string;
  name: string;
  avatar: unknown;
}

/** Touch target of at least 40 px, with a visible focus ring. */
export const BTN =
  'inline-flex min-h-10 shrink-0 items-center justify-center rounded-full px-4 text-[13px] font-bold transition-opacity disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';
export const BTN_SOLID = cn(BTN, 'bg-[var(--active)] text-[var(--active-fg)]');
export const BTN_QUIET = cn(BTN, 'border border-[var(--line-2)] bg-[var(--panel)] text-[var(--ink)]');

export function Who({
  person,
  size = 36,
  note,
  className,
}: {
  person: Person;
  size?: number;
  note?: string;
  /** Rows that never wrap pass `min-w-0` so a narrow screen truncates the name. */
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-[9rem] flex-1 items-center gap-3', className)}>
      <BuiltAvatar value={person.avatar} size={size} label="" />
      <div className="min-w-0">
        <p className="truncate text-[14px] font-semibold text-[var(--ink)]">{person.name}</p>
        {note && <p className="truncate text-[12px] text-[var(--ink-2)]">{note}</p>}
      </div>
    </div>
  );
}

/** A failed write, in the server's words. */
export function ErrorLine({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="mt-3 rounded-[14px] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--ink)]">
      {text}
    </p>
  ) : null;
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-[14px] bg-[var(--panel-2)]" />
      ))}
    </div>
  );
}

export function LoadFailed({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[14px] bg-[var(--panel-2)] px-3 py-3 text-[13px] text-[var(--ink)]">
      <span className="min-w-0 flex-1">{text}</span>
      <button type="button" onClick={onRetry} className={BTN_SOLID}>
        Try again
      </button>
    </div>
  );
}
