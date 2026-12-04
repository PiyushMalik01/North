'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { DailyResult } from './DailyResult';
import { SpeedBoard } from './SpeedBoard';
import { CodeBlock, FOCUS, PRIMARY } from './cards/parts';
import { MAX_GUESS, useOneShot } from './useOneShot';

const INPUT = `min-h-11 w-full min-w-0 rounded-[12px] border border-[var(--line-2)] bg-[var(--panel)] px-3 font-mono text-[14px] text-[var(--ink)] ${FOCUS}`;

/** One typed puzzle a day: what does this print? Four guesses, a hint after each miss. */
export function DailyPlayer() {
  const { dto, loadError, fault, sending, announce, guess, reload } = useOneShot();
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const done = dto?.state === 'solved' || dto?.state === 'failed';
  const was = useRef(false);
  const resultHead = useRef<HTMLDivElement>(null);

  // The next guess goes straight into the field; a finished puzzle moves focus to its result.
  useEffect(() => {
    if (!sending && dto && !done && was.current) input.current?.focus();
    if (done && was.current) resultHead.current?.focus();
  }, [dto, done, sending]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return setInvalid('Type a guess first.');
    if (t.length > MAX_GUESS) return setInvalid(`A guess is at most ${MAX_GUESS} characters.`);
    setInvalid(null);
    was.current = true;
    // Only clear what was sent: the learner may have typed on while the reply was in flight.
    if (await guess(t)) setText((cur) => (cur.trim() === t ? '' : cur));
    else input.current?.focus();
  }

  const left = dto ? dto.maxTries - dto.tries : 0;
  const problem = loadError && !dto ? loadError : null;

  return (
    <Page>
      <PageHeader zone="spark" title="Daily One-Shot" lead="One puzzle a day. What does this print? Four guesses, a hint after each miss." />
      {!dto && !problem && <p role="status" className="text-[13px] text-[var(--ink-2)]">Loading today&apos;s puzzle...</p>}
      {problem && (
        <Panel>
          <p role="alert" className="text-[13.5px] font-semibold text-[var(--ink)]">
            {problem.status === 401
                ? 'Your session ended. Sign in again to carry on.'
                : "Could not load today's puzzle."}
          </p>
          {problem.status === 401 ? (
            <Link href={ROUTES.LOGIN} className={`${PRIMARY} mt-3 inline-flex items-center`}>Sign in</Link>
          ) : (
            <button type="button" onClick={reload} className={`${PRIMARY} mt-3`}>Try again</button>
          )}
        </Panel>
      )}
      {dto && (
        <Panel>
          <div ref={resultHead} tabIndex={-1} className="outline-none">
            <h2 className="text-[17px] font-extrabold text-[var(--ink)]">Puzzle #{dto.number}</h2>
            <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">
              {done ? 'Finished for today.' : `${left} ${left === 1 ? 'guess' : 'guesses'} left of ${dto.maxTries}.`}
            </p>
          </div>
          <CodeBlock code={dto.code} label="Puzzle code" />
          {dto.guesses.length > 0 && (
            <ol aria-label="Your guesses" className="mt-3 flex flex-col gap-1.5">
              {dto.guesses.map((g, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-[13.5px] text-[var(--ink)]">
                  <span className="font-semibold text-[var(--ink-2)]">Guess {i + 1}</span>
                  <code className="min-w-0 break-all font-mono">{g.text}</code>
                  <span className="font-extrabold">{g.correct ? '✓ Right' : '✗ Wrong'}</span>
                </li>
              ))}
            </ol>
          )}
          {dto.hints.length > 0 && (
            <ul aria-label="Hints" className="mt-3 flex flex-col gap-1.5">
              {dto.hints.map((h, i) => (
                <li key={i} className="break-words text-[13.5px] text-[var(--ink)]">
                  <span className="font-semibold text-[var(--ink-2)]">Hint {i + 1}: </span>{h}
                </li>
              ))}
            </ul>
          )}
          {!done && (
            <form onSubmit={(e) => void submit(e)} className="mt-4" noValidate>
              <label htmlFor="daily-guess" className="text-[13px] font-semibold text-[var(--ink-2)]">What does it print?</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="daily-guess"
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-invalid={!!invalid}
                  aria-describedby={invalid ? 'daily-guess-error' : undefined}
                  className={INPUT}
                />
                <button type="submit" aria-disabled={sending} onClick={(e) => sending && e.preventDefault()} className={PRIMARY}>
                  {sending ? 'Checking...' : 'Guess'}
                </button>
              </div>
              {invalid && <p id="daily-guess-error" role="alert" className="mt-1.5 text-[13px] font-semibold text-[var(--ink)]">{invalid}</p>}
            </form>
          )}
          {fault && (
            <div role="alert" className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">
              <p>{fault.text}</p>
              {fault.status === 401 && <Link href={ROUTES.LOGIN} className={`${PRIMARY} mt-2 inline-flex items-center`}>Sign in</Link>}
            </div>
          )}
          {loadError && dto && (
            <div role="alert" className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">
              <p>Could not refresh today&apos;s puzzle.</p>
              <button type="button" onClick={reload} className={`${PRIMARY} mt-2`}>Try again</button>
            </div>
          )}
          {done && <DailyResult dto={dto} />}
          <p role="status" className="sr-only">{announce}</p>
        </Panel>
      )}
      <SpeedBoard />
    </Page>
  );
}
