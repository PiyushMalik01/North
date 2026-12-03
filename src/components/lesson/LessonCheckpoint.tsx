'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getCheckpointAnswer, postCheckpoint, type StoredCheckpoint } from '@/lib/lessons/client';
import { useAbsorbXp } from './useAbsorbXp';

interface LessonCheckpointProps {
  lessonId: string;
  prompt: string;
  options: string[];
}

/**
 * One multiple-choice question. The right answer only ever arrives from the
 * server, after the learner has picked. Keyed by lesson in the page, so the
 * next lesson starts clean.
 */
export function LessonCheckpoint({ lessonId, prompt, options }: LessonCheckpointProps) {
  const { status } = useSession();
  const absorb = useAbsorbXp();
  const [result, setResult] = useState<StoredCheckpoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A ref, not state: two clicks in one frame must not both get through.
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== 'authenticated') return;
    let current = true;
    void getCheckpointAnswer(lessonId).then((stored) => {
      // An answer given while this loaded is newer than what it found.
      if (current && stored && !sending.current) setResult((prev) => prev ?? stored);
    });
    return () => {
      current = false;
    };
  }, [lessonId, status]);

  if (status !== 'authenticated') return null;

  const pick = async (choice: number) => {
    if (sending.current || result) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const res = await postCheckpoint(lessonId, choice);
    sending.current = false;
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setResult({ ...res.data, chosenIndex: choice });
    absorb(res.data.progress);
  };

  return (
    <section aria-labelledby="lesson-checkpoint" className="mt-8 rounded-lg border border-[var(--border-color)] p-4">
      <h2 id="lesson-checkpoint" className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
        Checkpoint
      </h2>
      <p className="mt-2 text-[15px] font-medium text-[var(--text-primary)]">{prompt}</p>
      <ul className="mt-3 grid gap-2">
        {options.map((option, i) => {
          const right = result?.answerIndex === i;
          const wrong = result?.chosenIndex === i && !right;
          return (
            <li key={i}>
              <button
                type="button"
                aria-pressed={result?.chosenIndex === i}
                aria-disabled={busy || !!result}
                onClick={() => void pick(i)}
                className={cn(
                  'flex w-full min-w-0 items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  right
                    ? 'border-[var(--skill-completed)] bg-[var(--skill-completed)]/10 text-[var(--text-primary)]'
                    : wrong
                      ? 'border-[var(--border-hover)] text-[var(--text-muted)] line-through'
                      : 'border-[var(--border-color)] text-[var(--text-secondary)]',
                  !result && !busy && 'hover:bg-[var(--surface-1)]',
                  (busy || result) && 'cursor-default'
                )}
              >
                <span className="min-w-0 flex-1 break-words">{option}</span>
                {right && <Check size={14} className="mt-0.5 shrink-0" aria-label="Correct answer" />}
                {wrong && <X size={14} className="mt-0.5 shrink-0" aria-label="Your answer" />}
              </button>
            </li>
          );
        })}
      </ul>

      {result && (
        <div role="status" className="mt-3 text-sm text-[var(--text-secondary)]">
          <p className="font-medium text-[var(--text-primary)]">
            {result.correct ? 'Correct' : 'Not quite'}
            {result.xp > 0 && <span className="ml-2 text-xs text-[var(--accent)]">+{result.xp} XP</span>}
          </p>
          {result.explanation && <p className="mt-1">{result.explanation}</p>}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs text-[var(--text-secondary)]">
          {error}
        </p>
      )}
    </section>
  );
}
