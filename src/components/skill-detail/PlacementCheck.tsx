'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { startPlacementCheck, submitPlacementCheck } from '@/lib/platform/sync';
import type { PlacementResult, PlacementStart, SkillNodeDetail } from '@/lib/skills/types';

interface PlacementCheckProps {
  node: SkillNodeDetail;
  /** Called after the server records a pass, so the page can reload the skill. */
  onPlaced: () => void;
}

const box = 'rounded-xl border border-[var(--border-color)] p-4 text-sm text-[var(--text-primary)]';
const button = cn(
  'inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-medium',
  'border border-[var(--border-color)] text-[var(--text-secondary)]',
  'hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50'
);

/** Offered only for a skill the learner says they know. The full test still earns the XP. */
export function PlacementCheck({ node, onPlaced }: PlacementCheckProps) {
  const [check, setCheck] = useState<PlacementStart | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [busy, setBusy] = useState(false);

  const begin = async () => {
    setBusy(true);
    const out = await startPlacementCheck(node.id);
    setBusy(false);
    if (!out) return;
    setCheck(out);
    setAnswers(out.questions.map(() => null));
    setResult(null);
  };

  const submit = async () => {
    if (!check) return;
    setBusy(true);
    const out = await submitPlacementCheck(node.id, check.token, answers);
    setBusy(false);
    if (!out) {
      // Expired token or limit reached: the old questions are no use any more.
      setCheck(null);
      return;
    }
    setResult(out);
    setCheck(null);
    if (out.passed) onPlaced();
  };

  if (node.state === 'done') return null;
  if (result) {
    return (
      <div className={box} role="status">
        <p>
          {result.passed
            ? `You scored ${result.score}%. You skip ahead.`
            : `Not this time. You need ${node.passPercent}% to skip ahead.`}
        </p>
        {!result.passed && (
          <button type="button" className={cn(button, 'mt-3')} disabled={busy} onClick={() => void begin()}>
            Try again
          </button>
        )}
      </div>
    );
  }

  if (node.placed) {
    return <p className={box}>You placed out of this skill. The full test still earns the XP.</p>;
  }
  if (!node.claimedLevel) return null;

  if (!check) {
    return (
      <div className={cn(box, 'flex flex-wrap items-center justify-between gap-3')}>
        <p>You said you know this. Prove it in 5 questions and skip ahead.</p>
        <button type="button" className={button} disabled={busy} onClick={() => void begin()}>
          Start the check
        </button>
      </div>
    );
  }

  return (
    <div className={cn(box, 'space-y-5')}>
      {check.questions.map((q, i) => (
        <fieldset key={q.id} className="space-y-2">
          <legend className="font-medium">
            {i + 1}. {q.prompt}
          </legend>
          {q.options.map((option, j) => (
            <label key={j} className="flex cursor-pointer items-start gap-2 text-[var(--text-secondary)]">
              <input
                type="radio"
                name={q.id}
                checked={answers[i] === j}
                onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))}
                className="mt-1"
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <button
        type="button"
        className={button}
        disabled={busy || answers.some((a) => a === null)}
        onClick={() => void submit()}
      >
        Submit answers
      </button>
    </div>
  );
}
