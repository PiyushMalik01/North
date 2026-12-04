'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import type { ExplainResultDTO } from '@/lib/lessons/practice';
import { postExplain } from '@/lib/lessons/client';
import { explainMax, explainVia } from '@/lib/lessons/voice';
import { useAbsorbXp } from './useAbsorbXp';
import { EXPLAIN_BUTTON, LessonExplainResult } from './LessonExplainResult';
import { VoiceInput } from './VoiceInput';
import { useSpeechSupported } from './useSpeechInput';

// Neutral copy on purpose: a lesson without AI is slow for other reasons too.
const SLOW_MS = 1500;
const SLOW_COPY = 'Still working. This can take a few seconds.';

/**
 * "Say it straight": explain the lesson in your own words, then compare with
 * the model answer. Paste is blocked on purpose. The model answer comes from
 * the server on submit and is never in the page. Keyed by lesson in the page.
 */
export function LessonExplain({ lessonId, prompt }: { lessonId: string; prompt: string }) {
  const { status } = useSession();
  const absorb = useAbsorbXp();
  const [text, setText] = useState('');
  // True once speech has filled the box in this attempt; it lifts the length limit to the spoken one.
  const [spoke, setSpoke] = useState(false);
  const max = explainMax(spoke);
  const [listening, setListening] = useState(false);
  const voice = useSpeechSupported();
  const [modelAnswer, setModelAnswer] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<{ gotIt: boolean; xp: number } | null>(null);
  const [ai, setAi] = useState<ExplainResultDTO['ai'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [busy]);

  if (status !== 'authenticated') return null;

  const send = async (gotIt: boolean) => {
    if (sending.current || !text.trim()) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    const res = await postExplain(lessonId, text.trim(), gotIt, explainVia(spoke));
    sending.current = false;
    // The learner may have left this lesson while we waited; XP is still real, local state is not.
    if (res.ok) absorb(res.data.progress);
    if (!mounted.current) return;
    setBusy(false);
    if (!res.ok) return setError(res.message);
    // The server keeps the marked sentence; show that one beside its mark.
    setText(res.data.text);
    setModelAnswer(res.data.modelAnswer);
    if (res.data.ai) setAi(res.data.ai);
    // A pass has nothing left to earn. Otherwise the first call only reveals and the buttons give the verdict.
    if (res.data.ai?.passed) setVerdict({ gotIt: true, xp: res.data.xp });
    else if (modelAnswer !== null) setVerdict({ gotIt, xp: res.data.xp });
  };

  const block = (e: React.SyntheticEvent) => e.preventDefault();

  return (
    <section aria-labelledby="lesson-explain" aria-busy={busy} className="mt-6 rounded-lg border border-[var(--border-color)] p-4">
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
        maxLength={max}
        rows={4}
        readOnly={modelAnswer !== null || busy || listening}
        aria-busy={listening}
        onChange={(e) => {
          setText(e.target.value);
          if (!e.target.value) setSpoke(false);
        }}
        onPaste={block}
        onDrop={block}
        placeholder="In your own words"
        className="mt-3 w-full resize-none rounded-md border border-[var(--border-color)] bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent)]"
      />
      <div className="mt-1 flex items-start justify-between gap-3 text-xs text-[var(--text-muted)]">
        <span>
          {voice ? 'Say it or type it yourself.' : 'Type it yourself.'} Pasting is off, because the point is your own words.
        </span>
        <span className="shrink-0 tabular-nums" aria-live="off">
          {text.length}/{max}
        </span>
      </div>

      <VoiceInput
        text={text}
        disabled={busy || modelAnswer !== null}
        onListening={setListening}
        onTranscript={(next) => {
          setText(next);
          setSpoke(true);
        }}
      />

      {modelAnswer === null ? (
        <>
          <button
            type="button"
            aria-disabled={busy || !text.trim()}
            onClick={() => void send(false)}
            className={`${EXPLAIN_BUTTON} mt-3`}
          >
            {busy ? 'Checking' : 'Show the model answer'}
          </button>
          {slow && <p className="mt-3 text-sm text-[var(--text-secondary)]">{SLOW_COPY}</p>}
        </>
      ) : (
        <LessonExplainResult modelAnswer={modelAnswer} ai={ai} verdict={verdict} busy={busy} onSelfCheck={(g) => void send(g)} />
      )}
      <p role="status" className="sr-only">
        {slow ? SLOW_COPY : ai ? `North's mark: ${ai.score} out of 100` : ''}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-xs text-[var(--text-secondary)]">
          {error}
        </p>
      )}
    </section>
  );
}
