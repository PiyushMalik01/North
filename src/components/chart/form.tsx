'use client';

import { useId, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/**
 * Form pieces for the academics hub, in the cream app world.
 *
 * The shadcn dialog portals to <body>, outside the `.napp` shell, so the popup
 * carries the `napp` class itself to pick up the cream tokens.
 */

export function ChartDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="napp w-[85vw] max-w-4xl gap-0 rounded-[28px] bg-[var(--panel)] p-6 text-[var(--ink)] sm:p-8">
        <DialogTitle className="text-[22px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
          {title}
        </DialogTitle>
        <DialogDescription className="mt-1.5 max-w-[60ch] text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
          {description}
        </DialogDescription>
        <div className="mt-6 space-y-6">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

const control =
  'h-11 w-full rounded-[14px] border border-[var(--line-2)] bg-[var(--panel)] px-3.5 text-[14px] font-semibold text-[var(--ink)] placeholder:text-[var(--ink-3)] transition-colors focus-visible:border-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]/20 aria-invalid:border-[var(--danger)]';

interface FieldShell {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
}

function Shell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: FieldShell & { id: string; children: React.ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[12.5px] font-bold text-[var(--ink)]">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} role="alert" className="text-[12px] font-semibold text-[var(--danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-[12px] text-[var(--ink-2)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  className,
  ...input
}: FieldShell & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={control}
        {...input}
      />
    </Shell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  children,
  ...select
}: FieldShell & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(control, 'cursor-pointer')}
        {...select}
      >
        {children}
      </select>
    </Shell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className,
  ...area
}: FieldShell & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(control, 'h-auto min-h-[96px] resize-y py-3 leading-[1.5]')}
        {...area}
      />
    </Shell>
  );
}

/** Primary / secondary / danger actions, 44px tall so they are easy to hit. */
export function ActionButton({
  tone = 'primary',
  className,
  ...button
}: { tone?: 'primary' | 'quiet' | 'danger' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[13.5px] font-bold transition-[transform,background-color,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50',
        tone === 'primary' && 'bg-[var(--active)] text-[var(--active-fg)] hover:bg-black',
        tone === 'quiet' && 'bg-[var(--panel-2)] text-[var(--ink)] hover:bg-[var(--surface-3)]',
        tone === 'danger' &&
          'bg-[var(--danger-wash)] text-[var(--danger)] hover:bg-[var(--danger-wash-2)]',
        className
      )}
      {...button}
    />
  );
}

/** The footer row every chart form shares. */
export function FormActions({
  onCancel,
  submitLabel,
  pending,
  onDelete,
  deleteWarning,
  error,
}: {
  onCancel: () => void;
  submitLabel: string;
  pending: boolean;
  onDelete?: () => void;
  /** What else goes with it, shown on the confirm step. */
  deleteWarning?: string;
  error?: string | null;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-6">
      {error && (
        <p role="alert" className="text-[13px] font-semibold text-[var(--danger)]">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
        {onDelete && <DeleteButton onDelete={onDelete} pending={pending} warning={deleteWarning} />}
        <div className="flex flex-col-reverse gap-2.5 sm:ml-auto sm:flex-row">
          <ActionButton tone="quiet" onClick={onCancel} disabled={pending}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" disabled={pending}>
            {pending ? 'Saving…' : submitLabel}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

/** Delete takes two presses: the first arms it and says what goes with it. */
function DeleteButton({
  onDelete,
  pending,
  warning,
}: {
  onDelete: () => void;
  pending: boolean;
  warning?: string;
}) {
  const [armed, setArmed] = useState(false);
  if (!armed) {
    return (
      <ActionButton tone="danger" onClick={() => setArmed(true)} disabled={pending}>
        Delete
      </ActionButton>
    );
  }
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <ActionButton tone="danger" onClick={onDelete} disabled={pending} autoFocus>
        Yes, delete
      </ActionButton>
      <span className="text-[12px] font-semibold text-[var(--ink-2)]">
        {warning ?? 'This cannot be undone.'}
      </span>
    </div>
  );
}

/** A server or network error, in words a student can act on. */
export function messageOf(err: unknown): string {
  return err instanceof Error && err.message
    ? err.message
    : 'Could not save. Check your connection and try again.';
}
