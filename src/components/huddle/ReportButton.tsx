'use client';

import { useState } from 'react';
import { Flag } from 'lucide-react';
import { toast } from 'sonner';
import { apiPost } from '@/lib/huddle/client';
import { cn } from '@/lib/utils';

const REASONS = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'HATE', label: 'Hate' },
  { value: 'SELF_PROMO', label: 'Self promotion' },
  { value: 'OFF_TOPIC', label: 'Off topic' },
  { value: 'OTHER', label: 'Something else' },
] as const;

/**
 * Report a post or comment.
 *
 * The admin moderation queue rendered four hardcoded items because nothing
 * could ever produce a real report. This is where its rows come from.
 */
export function ReportButton({
  postId,
  commentId,
  className,
}: {
  postId?: string;
  commentId?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  async function report(reason: string) {
    setSending(true);
    try {
      await apiPost('/api/huddle/report', {
        ...(postId ? { postId } : { commentId }),
        reason,
      });
      setDone(true);
      setOpen(false);
      toast.success('Reported - a moderator will take a look.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send that report.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-xs', className)} style={{ color: 'var(--text-muted)' }}>
        <Flag size={12} /> reported
      </span>
    );
  }

  return (
    <span className={cn('relative inline-flex', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Report this"
        className="inline-flex items-center gap-1.5 text-xs transition-colors hover:text-[var(--text-secondary)]"
        style={{ color: 'var(--text-muted)' }}
      >
        <Flag size={12} /> report
      </button>

      {open && (
        <div
          className="absolute right-0 top-6 z-20 w-44 overflow-hidden rounded-xl border p-1 shadow-lg"
          style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
        >
          {REASONS.map((r) => (
            <button
              key={r.value}
              type="button"
              disabled={sending}
              onClick={() => void report(r.value)}
              className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)] disabled:opacity-50"
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
