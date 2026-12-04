'use client';

import { useRef, useState } from 'react';
import { Page } from '@/components/app/ui/Page';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { clampMark } from '@/lib/papers/logic';
import { paperError, saveMarks, type Attempt } from '@/lib/papers/client';
import { BUTTON_PRIMARY, BUTTON_QUIET, BackLink, PlainText } from './parts';

/** The learner marks their own written answers against the rubric. Choice questions were marked by the server. */
export function MarkStep({
  attempt,
  onDone,
  onSkip,
}: {
  attempt: Attempt;
  onDone: (a: Attempt) => void;
  onSkip: () => void;
}) {
  const written = attempt.paper.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => q.kind === 'WRITTEN');
  const [marks, setMarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(written.map(({ q }) => [q.id, String(attempt.selfMarks?.[q.id] ?? 0)]))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);

  async function save() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const body = Object.fromEntries(written.map(({ q }) => [q.id, clampMark(marks[q.id], q.marks)]));
      onDone(await saveMarks(attempt.id, body));
    } catch (e) {
      setError(paperError(e, 'save your marks'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Page>
      <BackLink href={ROUTES.CHART_PYQS}>Back to past papers</BackLink>
      <h1 className="text-[22px] font-extrabold text-[var(--ink)]">Mark your written answers</h1>
      <p className="mb-4 mt-1 max-w-[62ch] text-[13.5px] text-[var(--ink-2)]">
        Your multiple choice answers are already marked. For each written answer, read the marking points and give yourself marks honestly. Nobody else sees these.
      </p>
      <ol className="flex flex-col gap-3.5">
        {written.map(({ q, n }) => {
          const mine = attempt.answers?.[q.id];
          return (
            <Panel as="li" key={q.id} radius={18}>
              <p className="text-[13px] font-extrabold text-[var(--ink)]">{`Question ${n}`}</p>
              <PlainText className="mt-1 text-[14px] text-[var(--ink)]">{q.prompt}</PlainText>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="min-w-0 rounded-[14px] bg-[var(--panel-2)] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">Your answer</p>
                  <PlainText className="mt-1 text-[13.5px] text-[var(--ink)]">
                    {typeof mine === 'string' && mine.trim() ? mine : '(no answer)'}
                  </PlainText>
                </div>
                <div className="min-w-0 rounded-[14px] bg-[var(--panel-2)] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">Marking points</p>
                  <ul className="mt-1 list-disc pl-5 text-[13.5px] text-[var(--ink)]">
                    {(q.rubric ?? []).map((r, i) => (
                      <li key={i} className="whitespace-pre-wrap break-words">{r}</li>
                    ))}
                  </ul>
                  {q.explanation && <PlainText className="mt-2 text-[13px] text-[var(--ink-2)]">{q.explanation}</PlainText>}
                </div>
              </div>
              <label className="mt-3 flex flex-wrap items-center gap-2 text-[13px] font-bold text-[var(--ink)]">
                {`Your marks for question ${n}, out of ${q.marks}`}
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={q.marks}
                  step={1}
                  value={marks[q.id]}
                  onChange={(e) => setMarks({ ...marks, [q.id]: e.target.value })}
                  onBlur={() => setMarks({ ...marks, [q.id]: String(clampMark(marks[q.id], q.marks)) })}
                  className="min-h-[44px] w-24 rounded-[14px] border border-[var(--line-2)] bg-[var(--panel)] px-3 text-[14px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--active)]"
                />
              </label>
            </Panel>
          );
        })}
      </ol>
      {error && (
        <p role="alert" className="mt-3 text-[13px] font-semibold text-[var(--ink)]">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void save()} disabled={busy} className={BUTTON_PRIMARY}>
          {busy ? 'Saving...' : 'Save my marks'}
        </button>
        <button type="button" onClick={onSkip} disabled={busy} className={BUTTON_QUIET}>
          Skip for now
        </button>
      </div>
    </Page>
  );
}
