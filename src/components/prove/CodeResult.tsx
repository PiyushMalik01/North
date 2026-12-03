import { CheckCircle2, XCircle, Lock, Sparkles } from 'lucide-react';
import type { CodeVerdict } from '@/lib/assessments/types';

/** The `/api/grade` answer, as the client sees it. */
export interface GradeResponse {
  passed: boolean;
  passedCount: number;
  total: number;
  score: number;
  maxScore: number;
  results: {
    name: string;
    pass: boolean;
    sample: boolean;
    failure?: 'wrong-answer' | 'time-limit' | 'runtime-error';
    detail?: { stdin: string; expected: string; received: string; stderr: string };
  }[];
  compileError?: string;
  xpAwarded: number;
}

/** A run or a stored verdict from a skill test, in the shape the result card reads. */
export function asGrade(v: CodeVerdict): GradeResponse {
  return {
    passed: v.passedCount === v.total,
    passedCount: v.passedCount,
    total: v.total,
    score: v.passedCount,
    maxScore: v.total,
    results: v.results,
    compileError: v.compileError,
    xpAwarded: 0,
  };
}

const REASON = {
  'wrong-answer': 'Wrong answer',
  'time-limit': 'Time limit exceeded',
  'runtime-error': 'Runtime error',
};

function Block({ label, text, tone }: { label: string; text: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-2)]">
        {label}
      </p>
      <pre className={`mt-0.5 overflow-x-auto whitespace-pre-wrap break-words ${tone ?? ''}`}>
        {text || ' '}
      </pre>
    </div>
  );
}

export function CodeResult({ r }: { r: GradeResponse }) {
  return (
    <div className="mt-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-bold ${
            r.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
          }`}
        >
          {r.passed ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {r.passed ? 'All tests passed' : r.compileError ? 'Did not compile' : 'Some tests failed'}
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

      {r.compileError && (
        <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-red-50 px-3 py-2 font-mono text-[12px] text-red-700">
          {r.compileError}
        </pre>
      )}

      <div className="mt-3 space-y-1.5">
        {r.results.map((t) => (
          <div
            key={t.name}
            className="rounded-lg border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[12.5px]"
          >
            <div className="flex flex-wrap items-center gap-2">
              {t.pass ? (
                <CheckCircle2 size={14} className="text-emerald-600" />
              ) : (
                <XCircle size={14} className="text-red-500" />
              )}
              <span className="font-semibold text-[var(--ink)]">{t.name}</span>
              {!t.pass && t.failure && (
                <span className="text-[11.5px] text-red-600">{REASON[t.failure]}</span>
              )}
              {!t.sample && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-2)]">
                  <Lock size={10} /> hidden
                </span>
              )}
            </div>
            {t.sample && t.detail && !t.pass && (
              <div className="mt-2 grid gap-2 pl-6 font-mono text-[11.5px] text-[var(--ink)] min-[560px]:grid-cols-3">
                <Block label="Input" text={t.detail.stdin} />
                <Block label="Expected" text={t.detail.expected} tone="text-emerald-700" />
                <Block label="Your output" text={t.detail.received} tone="text-red-600" />
                {t.detail.stderr && (
                  <div className="min-[560px]:col-span-3">
                    <Block label="Error output" text={t.detail.stderr} tone="text-red-600" />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
