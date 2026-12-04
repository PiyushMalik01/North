'use client';

import { Terminal } from 'lucide-react';
import { PASTEL } from '@/components/app/ui/palette';
import type { FreeRun } from '@/lib/grader/piston';
import { cn } from '@/lib/utils';

export type RunState =
  | { s: 'idle' }
  | { s: 'running' }
  | { s: 'error'; message: string }
  | { s: 'done'; run: FreeRun };

const STATUS: Record<FreeRun['status'], string> = {
  ok: 'Finished',
  'compile-error': 'Did not compile',
  'time-limit': 'Stopped: took longer than 3 seconds',
  'runtime-error': 'Crashed',
};

/** What the program printed, and whether it matches the sample's expected output when there is one. */
export function DiveConsole({ state, expected }: { state: RunState; expected: string | null }) {
  const run = state.s === 'done' ? state.run : null;
  const bad = state.s === 'error' || (run && run.status !== 'ok');
  const clean = (t: string) =>
    t
      .replace(/\r/g, '')
      .replace(/[ \t]+$/gm, '')
      .replace(/\n+$/, '');
  const matches =
    run && run.status === 'ok' && expected !== null ? clean(run.stdout) === clean(expected) : null;

  let text =
    'Press Run. Your program runs in North’s code runner with the input above, and what it prints appears here.';
  if (state.s === 'running') text = 'Running...';
  if (state.s === 'error') text = state.message;
  if (run)
    text =
      run.compileOutput ?? ([run.stdout, run.stderr].filter(Boolean).join('\n') || '(no output)');

  return (
    <section
      className="rounded-[24px] border border-[var(--line)] bg-[var(--panel)] p-[18px]"
      aria-live="polite"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
          <Terminal size={12} strokeWidth={2.3} aria-hidden />
          Output{run ? ` · ${STATUS[run.status]}` : ''}
        </p>
        {matches !== null && (
          <span
            className="on-pastel rounded-full px-2.5 py-1 text-[11.5px] font-bold"
            style={{ background: matches ? PASTEL.mint.fill : PASTEL.salmon.fill }}
          >
            {matches
              ? 'Matches the sample’s expected output'
              : 'Differs from the sample’s expected output'}
          </span>
        )}
      </div>
      <pre
        className={cn(
          'min-h-[88px] whitespace-pre-wrap break-words rounded-[16px] p-3.5 font-mono text-[12.5px] leading-[1.6]',
          bad ? 'on-pastel' : 'bg-[var(--panel-2)]',
          run || state.s === 'error' ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'
        )}
        style={bad ? { background: PASTEL.salmon.wash } : undefined}
      >
        {text}
      </pre>
      {matches === false && expected !== null && (
        <details className="mt-2 text-[12.5px] text-[var(--ink-2)]">
          <summary className="cursor-pointer font-semibold">Expected output</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-[12px] bg-[var(--panel-2)] p-3 font-mono">
            {expected}
          </pre>
        </details>
      )}
    </section>
  );
}
