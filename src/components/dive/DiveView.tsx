'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, RotateCcw } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { CodeEditor } from '@/components/shared/CodeEditor';
import { INK, PASTEL } from '@/components/app/ui/palette';
import { ROUTES } from '@/constants';
import type { PublicChallenge } from '@/lib/grader';
import { LANGUAGES, LANGUAGE_IDS, type Language } from '@/lib/grader/languages';
import type { FreeRun } from '@/lib/grader/piston';
import { DiveConsole, type RunState } from './DiveConsole';
import { DiveRail } from './DiveRail';
import { SCRATCH, SCRATCH_ID, draftKey } from './scratch';

const readDraft = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * dive - write and run code in any of North's five languages. Programs run in
 * the same sandboxed code runner as graded tests, with the learner's own
 * input; nothing is scored. Drafts are kept in this browser.
 */
export default function DiveView({
  challenges,
  enabled,
}: {
  challenges: PublicChallenge[];
  enabled: boolean;
}) {
  const [exercise, setExercise] = useState(SCRATCH_ID);
  const [language, setLanguage] = useState<Language>('python');
  const challenge = challenges.find((c) => c.id === exercise) ?? null;
  const offered = challenge
    ? LANGUAGE_IDS.filter((l) => challenge.starters[l] !== undefined)
    : LANGUAGE_IDS;
  const lang = offered.includes(language) ? language : offered[0];
  const starter = challenge ? (challenge.starters[lang] ?? '') : SCRATCH[lang];

  const [code, setCode] = useState(starter);
  const [stdin, setStdin] = useState('');
  const [state, setState] = useState<RunState>({ s: 'idle' });
  const sample = challenge?.sampleTests.find((t) => t.stdin === stdin) ?? null;

  // A new exercise or language loads its draft, or the starter, and the first sample's input.
  const key = draftKey(exercise, lang);
  const [loaded, setLoaded] = useState('');
  if (loaded !== key) {
    setLoaded(key);
    setCode((typeof window !== 'undefined' && readDraft(key)) || starter);
    setStdin(challenge?.sampleTests[0]?.stdin ?? '');
    setState({ s: 'idle' });
  }
  useEffect(() => {
    try {
      if (code === starter) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, code);
    } catch {
      // Private browsing: drafts are simply not kept.
    }
  }, [key, code, starter]);

  async function run() {
    setState({ s: 'running' });
    try {
      const res = await fetch('/api/dive/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang, source: code, stdin }),
      });
      const data = (await res.json().catch(() => null)) as (FreeRun & { error?: string }) | null;
      if (!res.ok || !data) {
        setState({ s: 'error', message: data?.error ?? `The run failed (${res.status}).` });
        return;
      }
      setState({ s: 'done', run: data });
    } catch {
      setState({ s: 'error', message: 'Could not reach North. Check your connection.' });
    }
  }

  return (
    <Page>
      <PageHeader
        zone="dive"
        title="Write and run code"
        lead="JavaScript, Python, Java, C or C++, run in North's code runner with your own input. Nothing here is graded: it is for trying things until they work."
        actions={
          <button
            type="button"
            onClick={() => setCode(starter)}
            disabled={code === starter}
            className="flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:text-[var(--ink-3)]"
          >
            <RotateCcw size={13} strokeWidth={2.3} aria-hidden />
            Reset to starter
          </button>
        }
      />
      {!enabled && (
        <EmptyState
          title="The code runner is off on this deployment"
          body="You can still write code here; running it needs the runner switched on."
        />
      )}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-[236px_1fr]">
        <DiveRail challenges={challenges} selected={exercise} onSelect={setExercise} />
        <div className="flex min-w-0 flex-col gap-3.5">
          <section
            className="rounded-[24px] p-[18px]"
            style={{ background: PASTEL.purple.fill, color: INK }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] opacity-60">
              {challenge ? 'The challenge' : 'Scratchpad'}
            </p>
            <p className="mt-1.5 whitespace-pre-line text-[14px] font-semibold leading-[1.55]">
              {challenge
                ? challenge.prompt
                : 'Anything you like. Type input in the box below the editor; your program reads it as standard input.'}
            </p>
            {challenge && (
              <Link
                href={ROUTES.PROVE_CODE}
                className="mt-2 inline-block text-[12.5px] font-bold underline"
              >
                Ready? Submit it in Prove for {challenge.xp} XP
              </Link>
            )}
          </section>

          <Pills
            options={offered.map((l) => ({ value: l, label: LANGUAGES[l].label }))}
            value={lang}
            onChange={(v) => setLanguage(v as Language)}
            layoutId="dive-language"
            ariaLabel="Language"
            size="sm"
          />

          <section className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--panel)]">
            <div className="overflow-hidden rounded-[20px] p-1.5">
              <CodeEditor
                height="380px"
                label="Code"
                path={key}
                language={LANGUAGES[lang].monaco}
                value={code}
                onChange={setCode}
              />
            </div>
            <div className="border-t border-[var(--line)] px-4 py-3">
              <label className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
                Input (standard input)
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  rows={3}
                  spellCheck={false}
                  className="mt-1.5 block w-full resize-y rounded-[12px] bg-[var(--panel-2)] p-2.5 font-mono text-[12.5px] normal-case tracking-normal text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                />
              </label>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {challenge ? (
                  <div className="flex flex-wrap gap-1.5">
                    {challenge.sampleTests.map((t, i) => (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => setStdin(t.stdin)}
                        className="min-h-[34px] rounded-full bg-[var(--panel-2)] px-3 text-[12px] font-bold"
                      >
                        Sample {i + 1}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11.5px] font-semibold text-[var(--ink-3)]">
                    Runs in North&apos;s code runner, never in your browser.
                  </p>
                )}
                <button
                  type="button"
                  onClick={run}
                  disabled={!enabled || state.s === 'running' || !code.trim()}
                  className="flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] disabled:opacity-50"
                >
                  <Play size={14} strokeWidth={2.4} aria-hidden />
                  {state.s === 'running' ? 'Running...' : 'Run'}
                </button>
              </div>
            </div>
          </section>

          <DiveConsole state={state} expected={sample?.expected ?? null} />
        </div>
      </div>
    </Page>
  );
}
