'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag } from 'lucide-react';
import { toast } from 'sonner';
import { apiPost } from '@/lib/huddle/client';
import { cn } from '@/lib/utils';

const MENU_W = 176; // w-44
const MENU_H = 200; // six reasons

const REASONS = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'HATE', label: 'Hate' },
  { value: 'SELF_PROMO', label: 'Self promotion' },
  { value: 'OFF_TOPIC', label: 'Off topic' },
  { value: 'OTHER', label: 'Something else' },
] as const;

/**
 * Report a post, comment or chat message.
 *
 * The admin moderation queue rendered four hardcoded items because nothing
 * could ever produce a real report. This is where its rows come from.
 */
export function ReportButton({
  postId,
  commentId,
  messageId,
  align = 'right',
  className,
}: {
  postId?: string;
  commentId?: string;
  messageId?: string;
  /** Which edge the reason menu lines up with. */
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);

  // The menu is portalled to <body> and fixed to the viewport, so neither a
  // scrolling box (a chat) nor a transformed page wrapper can cut it off. It opens below the button, or above when the window has no room.
  function toggle() {
    if (open || !btn.current) return setOpen(false);
    const r = btn.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom > MENU_H + 12;
    setAt({
      top: below ? r.bottom + 6 : Math.max(8, r.top - MENU_H - 6),
      left:
        align === 'right'
          ? Math.max(8, r.right - MENU_W)
          : Math.min(r.left, window.innerWidth - MENU_W - 8),
    });
    setOpen(true);
  }

  // Close on scroll, resize, Escape, or a click elsewhere.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('[data-report-menu]') && e.target !== btn.current)
        close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  async function report(reason: string) {
    setSending(true);
    try {
      await apiPost('/api/huddle/report', {
        ...(postId ? { postId } : messageId ? { messageId } : { commentId }),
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
      <span
        className={cn('inline-flex items-center gap-1.5 text-xs', className)}
        style={{ color: 'var(--text-muted)' }}
      >
        <Flag size={12} /> reported
      </span>
    );
  }

  return (
    <span className={cn('relative inline-flex', className)}>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label="Report this"
        className="inline-flex items-center gap-1.5 text-xs transition-colors hover:text-[var(--text-secondary)]"
        style={{ color: 'var(--text-muted)' }}
      >
        <Flag size={12} /> report
      </button>

      {open &&
        at &&
        createPortal(
          // .napp carries the app's colour tokens; this wrapper has no size of its own.
          <div className="napp">
            <div
              data-report-menu
              role="menu"
              className="fixed z-50 w-44 overflow-hidden rounded-xl border p-1 shadow-lg"
              style={{
                top: at.top,
                left: at.left,
                background: 'var(--scene-card)',
                borderColor: 'var(--scene-card-border)',
              }}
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
          </div>,
          document.body
        )}
    </span>
  );
}
