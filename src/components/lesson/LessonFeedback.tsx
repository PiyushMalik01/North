'use client';

import { useEffect, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getLessonFeedback, putLessonFeedback } from '@/lib/lessons/client';

type Answer = { helpful: boolean; reason: string | null };

/**
 * "Was this helpful?" Private to the learner: they never see anyone's totals.
 * The parent keys this by lesson, so moving to the next lesson starts it fresh.
 */
export function LessonFeedback({ lessonId }: { lessonId: string }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Only the newest request may change what is on screen.
  const latest = useRef(0);

  useEffect(() => {
    let current = true;
    void getLessonFeedback(lessonId).then((res) => {
      // An answer given while this loaded is newer than what it found.
      if (!current || latest.current > 0 || !res.ok || !res.feedback) return;
      setAnswer(res.feedback);
      setReason(res.feedback.reason ?? '');
    });
    return () => {
      current = false;
    };
  }, [lessonId]);

  const send = async (helpful: boolean, text?: string) => {
    const seq = ++latest.current;
    const before = answer;
    setBusy(true);
    setError(null);
    setAnswer({ helpful, reason: text ?? null });
    const res = await putLessonFeedback(lessonId, helpful, text);
    if (seq !== latest.current) return;
    setBusy(false);
    if (res.ok) setAnswer(res.feedback);
    else {
      setAnswer(before);
      setError(res.message);
    }
  };

  const pick = (helpful: boolean) => {
    if (busy || answer?.helpful === helpful) return;
    if (helpful) setReason('');
    void send(helpful);
  };

  return (
    <section aria-labelledby="lesson-feedback" className="rounded-lg border border-[var(--border-color)] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="lesson-feedback" className="text-sm font-medium text-[var(--text-primary)]">
          Was this helpful?
        </h2>
        <div className="flex gap-2">
          <Choice label="Helpful" disabled={busy} active={answer?.helpful === true} onClick={() => pick(true)}>
            <ThumbsUp size={14} />
          </Choice>
          <Choice label="Not helpful" disabled={busy} active={answer?.helpful === false} onClick={() => pick(false)}>
            <ThumbsDown size={14} />
          </Choice>
        </div>
        {answer && !error && (
          <span className="text-xs text-[var(--text-muted)]" role="status">
            {busy ? 'Saving...' : 'Thanks'}
          </span>
        )}
      </div>

      {answer?.helpful === false && (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void send(false, reason.trim());
          }}
        >
          <label className="sr-only" htmlFor="lesson-feedback-reason">
            What was missing? (optional)
          </label>
          <input
            id="lesson-feedback-reason"
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What was missing? (optional)"
            className="min-w-0 flex-1 rounded-md border border-[var(--border-color)] bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-md border border-[var(--border-hover)] px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-1)] disabled:opacity-50"
          >
            Send
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs text-[var(--text-secondary)]">
          {error}
        </p>
      )}
    </section>
  );
}

function Choice({
  label,
  disabled,
  active,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors disabled:opacity-60',
        active
          ? 'border-[var(--accent)] text-[var(--text-primary)]'
          : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--surface-1)]'
      )}
    >
      {children}
      {label}
    </button>
  );
}
