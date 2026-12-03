'use client';

import { useRef, useState } from 'react';
import { Play, Loader2 } from 'lucide-react';

import { CodeEditor } from '@/components/shared/CodeEditor';
import { Pills } from '@/components/app/ui/Pills';
import { downloadFileName, saveText } from '@/lib/grader/download';
import { LANGUAGES, LANGUAGE_IDS, type Language } from '@/lib/grader/languages';
import { sittingStart } from '@/lib/grader/sitting';
import type { PublicChallenge } from '@/lib/grader';
import { CodeGhost } from './CodeGhost';
import { CodeHistory } from './CodeHistory';
import { CodePrompt } from './CodePrompt';
import { CodeResult, type GradeResponse } from './CodeResult';

export function CodeChallenge({
  challenge,
  gradingEnabled,
}: {
  challenge: PublicChallenge;
  gradingEnabled: boolean;
}) {
  const offered = LANGUAGE_IDS.filter((l) => challenge.starters[l] !== undefined);
  const [language, setLanguage] = useState<Language>(offered[0]);
  // What the learner has typed, per language. A language never typed in shows its starter.
  const [edits, setEdits] = useState<Partial<Record<Language, string>>>({});
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [historyKey, setHistoryKey] = useState(0);
  // The buffers as they are now, so a Load that resolves later checks what is there then.
  const editsRef = useRef(edits);
  const runningRef = useRef(false);

  const source = edits[language] ?? challenge.starters[language] ?? '';

  function edit(lang: Language, value: string) {
    editsRef.current = { ...editsRef.current, [lang]: value };
    setEdits(editsRef.current);
  }

  function loadFromHistory(next: Language, loaded: string) {
    const starter = challenge.starters[next] ?? '';
    const current = editsRef.current[next] ?? starter;
    const untouched = current === starter || current === loaded;
    if (!untouched && !window.confirm(`Replace your current ${LANGUAGES[next].label} code?`)) return;
    edit(next, loaded);
    setLanguage(next);
    // A result on screen may belong to a run still in flight: leave it alone.
    if (!runningRef.current) {
      setResult(null);
      setError(null);
    }
  }

  function pick(next: string) {
    setLanguage(next as Language);
    setResult(null);
    setError(null);
  }

  async function submit() {
    if (runningRef.current) return;
    const elapsedMs = Date.now() - sittingStart(challenge.id);
    runningRef.current = true;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.id, language, source, elapsedMs }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? `Grader returned ${res.status}. Please try again.`);
        return;
      }
      setResult((await res.json()) as GradeResponse);
    } catch {
      setError('Could not reach the grader. Check your connection and retry.');
    } finally {
      runningRef.current = false;
      setRunning(false);
      setHistoryKey((k) => k + 1);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-4 p-4 lg:flex-row">
      {/* left: prompt + sample tests */}
      <CodePrompt challenge={challenge} />

      {/* right: editor + run + results */}
      <div className="min-w-0 flex-1">
        <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-2.5">
            <Pills
              size="sm"
              layoutId="code-language"
              ariaLabel="Language"
              className="max-w-full"
              value={language}
              onChange={running ? undefined : pick}
              options={offered.map((l) => ({ value: l, label: LANGUAGES[l].label }))}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-mono text-[12px] text-[var(--ink-2)]">
                {LANGUAGES[language].file}
              </span>
              <button
                type="button"
                onClick={() => saveText(downloadFileName(challenge.id, language), source)}
                className="rounded-full border border-[var(--line)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ink)] transition hover:bg-[var(--panel-2)]"
              >
                Download
              </button>
              <button
                onClick={submit}
                disabled={running || !gradingEnabled}
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-semibold transition hover:opacity-90 disabled:opacity-50"
                style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
              >
                {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                {running ? 'Running…' : 'Submit'}
              </button>
            </div>
          </div>
          {!gradingEnabled && (
            <p
              role="status"
              className="border-b border-[var(--line)] px-4 py-2.5 text-[12.5px] text-[var(--ink-2)]"
            >
              Submissions are off because no code runner is set up here. You can still read the
              challenge and draft a solution.
            </p>
          )}
          <CodeEditor
            height="340px"
            label="Solution"
            language={LANGUAGES[language].monaco}
            path={`solution/${LANGUAGES[language].file}`}
            value={source}
            onChange={(v) => edit(language, v)}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
          >
            {error}
          </div>
        )}

        {result && <CodeResult r={result} />}

        <CodeGhost challengeId={challenge.id} refreshKey={historyKey} />

        {/* Practice screen only: history and download must never appear in a skill test (CodingSection). */}
        <CodeHistory
          challengeId={challenge.id}
          offered={offered}
          refreshKey={historyKey}
          grading={running}
          onLoad={loadFromHistory}
        />
      </div>
    </div>
  );
}
