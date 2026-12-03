'use client';

import { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, CheckCircle2, XCircle, Lock, Loader2, Sparkles } from 'lucide-react';

import { INK, PASTEL } from '@/components/app/ui/palette';

/** Client-safe challenge shape (mirrors PublicChallenge from the grader). */
export interface PublicChallenge {
  id: string;
  title: string;
  prompt: string;
  entry: string;
  starter: string;
  xp: number;
  sampleTests: { name: string; args: unknown[]; expected: unknown }[];
  hiddenTestCount: number;
}

interface TestResult {
  name: string;
  pass: boolean;
  sample: boolean;
  detail?: { args: unknown[]; expected: unknown; received: unknown };
  error?: string;
}

interface GradeResponse {
  passed: boolean;
  passedCount: number;
  total: number;
  score: number;
  maxScore: number;
  results: TestResult[];
  logs: string[];
  runtimeError?: string;
  timedOut?: boolean;
  xpAwarded: number;
}

const fmt = (v: unknown) => JSON.stringify(v);

export function CodeChallenge({
  challenge,
  gradingEnabled,
}: {
  challenge: PublicChallenge;
  gradingEnabled: boolean;
}) {
  const [source, setSource] = useState(challenge.starter);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.id, source }),
      });
      if (!res.ok) {
        setError(`Grader returned ${res.status}. Please try again.`);
        return;
      }
      setResult((await res.json()) as GradeResponse);
    } catch {
      setError('Could not reach the grader. Check your connection and retry.');
    } finally {
      setRunning(false);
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
          <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--ink-2)]">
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
                className="rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 font-mono text-[12px] text-[var(--ink)]"
              >
                <span className="text-[var(--ink-2)]">{challenge.entry}(</span>
                {t.args.map((a) => fmt(a)).join(', ')}
                <span className="text-[var(--ink-2)]">) → </span>
                <span className="font-semibold">{fmt(t.expected)}</span>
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
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-2.5">
            <span className="font-mono text-[12px] text-[var(--ink-2)]">solution.js</span>
            <button
              onClick={submit}
              disabled={running || !gradingEnabled}
              className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-semibold transition hover:opacity-90 disabled:opacity-50"
              style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
            >
              {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              {running ? 'Grading in sandbox…' : 'Submit'}
            </button>
          </div>
          {!gradingEnabled && (
            <p
              role="status"
              className="border-b border-[var(--line)] px-4 py-2.5 text-[12.5px] text-[var(--ink-2)]"
            >
              Submissions are paused while the code runner is being replaced. You can still read
              the challenge and draft a solution.
            </p>
          )}
          <Editor
            height="340px"
            defaultLanguage="javascript"
            value={source}
            onChange={(v) => setSource(v ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 13.5,
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              padding: { top: 12 },
            }}
          />
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            {error}
          </div>
        )}

        {result && <ResultPanel r={result} entry={challenge.entry} />}
      </div>
    </div>
  );
}

function ResultPanel({ r, entry }: { r: GradeResponse; entry: string }) {
  return (
    <div className="mt-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      {/* verdict */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-bold ${
            r.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
          }`}
        >
          {r.passed ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {r.passed ? 'All tests passed' : 'Some tests failed'}
        </span>
        <span className="text-[13px] font-semibold text-[var(--ink)]">
          {r.passedCount} / {r.total} · score {r.score}
        </span>
        {r.passed && r.xpAwarded > 0 && (
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold">
            <Sparkles size={13} /> +{r.xpAwarded} XP
          </span>
        )}
      </div>

      {r.timedOut && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
          Timed out - the sandbox stopped your code for exceeding the time limit (possible infinite
          loop).
        </p>
      )}
      {r.runtimeError && !r.timedOut && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 font-mono text-[12px] text-red-700">
          {r.runtimeError}
        </p>
      )}

      {/* per-test */}
      <div className="mt-3 space-y-1.5">
        {r.results.map((t, i) => (
          <div
            key={i}
            className="rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[12.5px]"
          >
            <div className="flex items-center gap-2">
              {t.pass ? (
                <CheckCircle2 size={14} className="text-emerald-600" />
              ) : (
                <XCircle size={14} className="text-red-500" />
              )}
              <span className="font-semibold text-[var(--ink)]">{t.name}</span>
              {!t.sample && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-2)]">
                  <Lock size={10} /> hidden
                </span>
              )}
            </div>
            {t.sample && t.detail && !t.pass && (
              <div className="mt-1 pl-6 font-mono text-[11.5px] text-[var(--ink-2)]">
                {entry}({t.detail.args.map((a) => fmt(a)).join(', ')}) → got{' '}
                <span className="text-red-600">{fmt(t.detail.received)}</span>, expected{' '}
                <span className="text-emerald-700">{fmt(t.detail.expected)}</span>
              </div>
            )}
            {t.error && (
              <div className="mt-1 pl-6 font-mono text-[11.5px] text-red-600">{t.error}</div>
            )}
          </div>
        ))}
      </div>

      {r.logs.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-2)]">
            Console
          </p>
          <pre
            className="mt-1 max-h-32 overflow-auto rounded-lg px-3 py-2 font-mono text-[12px]"
            style={{ background: INK, color: 'var(--panel)' }}
          >
            {r.logs.join('\n')}
          </pre>
        </div>
      )}
    </div>
  );
}
