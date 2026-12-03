'use client';

import { useState } from 'react';
import { Play, Lock, Loader2, Sparkles } from 'lucide-react';

import { CodeEditor } from '@/components/shared/CodeEditor';
import { PASTEL } from '@/components/app/ui/palette';
import { Pills } from '@/components/app/ui/Pills';
import { downloadFileName, saveText } from '@/lib/grader/download';
import { LANGUAGES, LANGUAGE_IDS, type Language } from '@/lib/grader/languages';
import type { PublicChallenge } from '@/lib/grader';
import { CodeHistory } from './CodeHistory';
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

  const source = edits[language] ?? challenge.starters[language] ?? '';

  function loadFromHistory(next: Language, loaded: string) {
    const current = edits[next] ?? challenge.starters[next] ?? '';
    const untouched = current === (challenge.starters[next] ?? '') || current === loaded;
    if (!untouched && !window.confirm(`Replace your current ${LANGUAGES[next].label} code?`)) return;
    setEdits((e) => ({ ...e, [next]: loaded }));
    pick(next);
  }

  function pick(next: string) {
    setLanguage(next as Language);
    setResult(null);
    setError(null);
  }

  async function submit() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.id, language, source }),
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
      setRunning(false);
      setHistoryKey((k) => k + 1);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-4 p-4 lg:flex-row">
      {/* left: prompt + sample tests */}
      <div className="lg:w-[38%] lg:min-w-[320px]">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">
            Prove / Coding challenge
          </p>
          <h1 className="mt-1 text-[22px] font-bold text-[var(--ink)]">{challenge.title}</h1>
          <p className="mt-3 whitespace-pre-line text-[13.5px] leading-[1.65] text-[var(--ink-2)]">
            {challenge.prompt}
          </p>
          <div className="mt-4 flex items-center gap-2 text-[12px] text-[var(--ink-2)]">
            <Sparkles size={14} style={{ color: PASTEL.gold.deco }} />
            <span>{challenge.xp} XP on a full pass</span>
          </div>

          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-2)]">
            Sample tests
          </p>
          <div className="mt-2 space-y-1.5">
            {challenge.sampleTests.map((t) => (
              <div
                key={t.name}
                className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 font-mono text-[12px] text-[var(--ink)]"
              >
                <div className="min-w-0">
                  <p className="text-[10.5px] uppercase tracking-[0.1em] text-[var(--ink-2)]">Input</p>
                  <pre className="whitespace-pre-wrap break-words">{t.stdin || ' '}</pre>
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] uppercase tracking-[0.1em] text-[var(--ink-2)]">Output</p>
                  <pre className="whitespace-pre-wrap break-words font-semibold">{t.expected || ' '}</pre>
                </div>
              </div>
            ))}
            <div className="pt-1 text-[12px] text-[var(--ink-2)]">
              <Lock size={11} className="mb-0.5 mr-1 inline" />
              {challenge.hiddenTestCount} hidden test
              {challenge.hiddenTestCount === 1 ? '' : 's'} run on the server.
            </div>
          </div>
        </div>
      </div>

      {/* right: editor + run + results */}
      <div className="min-w-0 flex-1">
        <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-2.5">
            <Pills
              size="sm"
              layoutId="code-language"
              ariaLabel="Language"
              value={language}
              onChange={running ? undefined : pick}
              options={offered.map((l) => ({ value: l, label: LANGUAGES[l].label }))}
            />
            <div className="flex items-center gap-3">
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
            onChange={(v) => setEdits((e) => ({ ...e, [language]: v }))}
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

        {/* Practice screen only: history and download must never appear in a skill test (CodingSection). */}
        <CodeHistory
          challengeId={challenge.id}
          offered={offered}
          refreshKey={historyKey}
          onLoad={loadFromHistory}
        />
      </div>
    </div>
  );
}
