'use client';

import { useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import type { ExplainResultDTO } from '@/lib/lessons/practice';
import { postExplain } from '@/lib/lessons/client';
import { useAbsorbXp } from './useAbsorbXp';

const MAX = 200;
const BUTTON =
  'rounded-md border border-[var(--border-hover)] px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-1)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/**
 * "Say it straight": explain the lesson in your own words, then compare with
 * the model answer. Paste is blocked on purpose. The model answer comes from
 * the server on submit and is never in the page. Keyed by lesson in the page.
 */
export function LessonExplain({ lessonId, prompt }: { lessonId: string; prompt: string }) {
  const { status } = useSession();
  const absorb = useAbsorbXp();
  const [text, setText] = useState('');
  const [modelAnswer, setModelAnswer] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<{ gotIt: boolean; xp: number } | null>(null);
  const [ai, setAi] = useState<ExplainResultDTO['ai'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);

  if (status !== 'authenticated') return null;

  const send = async (gotIt: boolean) => {
    if (sending.current || !text.trim()) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const res = await postExplain(lessonId, text.trim(), gotIt);
    sending.current = false;
    setBusy(false);
    if (!res.ok) return setError(res.message);
    setModelAnswer(res.data.modelAnswer);
    if (res.data.ai) setAi(res.data.ai);
    // A pass has nothing left to earn. Otherwise the first call only reveals and the buttons give the verdict.
    if (res.data.ai?.passed) setVerdict({ gotIt: true, xp: res.data.xp });
    else if (modelAnswer !== null) setVerdict({ gotIt, xp: res.data.xp });
    absorb(res.data.progress);
  };

  const block = (e: React.SyntheticEvent) => e.preventDefault();

  return (
    <section aria-labelledby="lesson-explain" className="mt-6 rounded-lg border border-[var(--border-color)] p-4">
      <h2 id="lesson-explain" className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
        Say it straight
      </h2>
      <p className="mt-2 text-[15px] font-medium text-[var(--text-primary)]">{prompt}</p>

      <label htmlFor="lesson-explain-text" className="sr-only">
        Your explanation
      </label>
      <textarea
        id="lesson-explain-text"
        value={text}
        maxLength={MAX}
        rows={4}
        readOnly={modelAnswer !== null}
        onChange={(e) => setText(e.target.value)}
        onPaste={block}
        onDrop={block}
        placeholder="In your own words"
        className="mt-3 w-full resize-none rounded-md border border-[var(--border-color)] bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)]"
      />
      <div className="mt-1 flex items-start justify-between gap-3 text-xs text-[var(--text-muted)]">
        <span>Type it yourself. Pasting is off, because the point is your own words.</span>
        <span className="shrink-0 tabular-nums" aria-live="off">
          {text.length}/{MAX}
        </span>
      </div>

      {modelAnswer === null ? (
        <button
          type="button"
          aria-disabled={busy || !text.trim()}
          onClick={() => void send(false)}
          className={`${BUTTON} mt-3`}
        >
          {busy ? 'Checking' : 'Show the model answer'}
        </button>
      ) : (
        <div role="status" className="mt-4 space-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Model answer</p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">{modelAnswer}</p>
          </div>
          {ai && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                North&apos;s mark: {ai.score}/100
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{ai.feedback}</p>
            </div>
          )}
          {verdict ? (
            <p className="text-sm text-[var(--text-secondary)]">
              {verdict.gotIt ? 'Nice.' : 'Read it once more, then try again later.'}
              {verdict.xp > 0 && <span className="ml-2 text-xs text-[var(--accent)]">+{verdict.xp} XP</span>}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[var(--text-secondary)]">Did you get it?</span>
              <button type="button" aria-disabled={busy} onClick={() => void send(true)} className={BUTTON}>
                I got it
              </button>
              <button type="button" aria-disabled={busy} onClick={() => void send(false)} className={BUTTON}>
                Not yet
              </button>
            </div>
          )}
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
