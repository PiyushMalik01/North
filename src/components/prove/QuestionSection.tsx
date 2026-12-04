'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { OpenedSection } from '@/lib/assessments/types';
import { Panel } from '@/components/app/ui/Panel';
import { CountdownBar } from './CountdownBar';
import { OptionList } from './OptionList';
import { PrimaryButton } from './PrimaryButton';
import { isTimeUp } from './deadline';
import { useCountdown } from './useCountdown';
import { answersKey, useStoredState } from './useStoredState';

type Answers = (number | null)[];

interface QuestionSectionProps {
  attemptId: string;
  section: OpenedSection;
  /** Server time minus device time, so the clock is the server's. */
  offsetMs: number;
  /** Resolves true when the server took the answers. */
  onSubmit: (answers: Answers) => Promise<boolean>;
  /** Timed sittings only: told of every change, and once on load if some answers were kept. */
  onChange?: (answers: Answers) => void;
}

/** A quiz or a rapid-fire round: every question on one page, answers kept across a refresh. */
export function QuestionSection({ attemptId, section, offsetMs, onSubmit, onChange }: QuestionSectionProps) {
  const n = section.questions.length;
  const [answers, setAnswers] = useStoredState<Answers>(
    answersKey(attemptId, section.kind),
    Array<null>(n).fill(null),
    (v): v is Answers =>
      Array.isArray(v) && v.length === n && v.every((x) => x === null || Number.isInteger(x))
  );
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const left = useCountdown(section.startedAt, section.timeLimitSec, offsetMs);
  const timeUp = left !== null && isTimeUp(left);
  const autoSent = useRef(false);
  const blank = answers.filter((a) => a === null).length;

  const send = async () => {
    if (busy) return;
    setBusy(true);
    if (!(await onSubmit(answers))) setBusy(false);
  };

  // A second before the limit, so the answers arrive in time: send what was chosen as it stands.
  const sendAtZero = useEffectEvent(() => void send());
  useEffect(() => {
    // Once only, so a StrictMode re-run cannot send it twice.
    if (timeUp && !autoSent.current) {
      autoSent.current = true;
      sendAtZero();
    }
  }, [timeUp]);

  const choose = (i: number, j: number) => {
    const next = answers.map((a, k) => (k === i ? j : a));
    setAnswers(next);
    onChange?.(next);
  };

  // Answers kept across a refresh are not on the server yet: hand them over once.
  const keep = useEffectEvent(() => {
    if (answers.some((a) => a !== null)) onChange?.(answers);
  });
  useEffect(() => keep(), []);

  return (
    <div className="space-y-4">
      {left !== null && section.timeLimitSec && (
        <CountdownBar left={left} limitSec={section.timeLimitSec} />
      )}

      {section.questions.map((q, i) => (
        <Panel key={q.id} className="p-5">
          <OptionList
            number={i + 1}
            name={`${section.kind}-${q.id}`}
            prompt={q.prompt}
            options={q.options}
            value={answers[i] ?? null}
            disabled={busy}
            onChange={(j) => choose(i, j)}
          />
        </Panel>
      ))}

      {confirming && blank > 0 ? (
        <Panel tone="cream" radius={18} className="space-y-3 p-4" >
          <p role="alert" className="text-[13px] font-semibold text-[var(--ink)]">
            {blank} question{blank === 1 ? ' is' : 's are'} unanswered. Unanswered questions score
            nothing.
          </p>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={() => void send()} disabled={busy}>
              {busy ? 'Submitting' : 'Submit anyway'}
            </PrimaryButton>
            <PrimaryButton quiet onClick={() => setConfirming(false)} disabled={busy}>
              Keep answering
            </PrimaryButton>
          </div>
        </Panel>
      ) : (
        <PrimaryButton
          onClick={() => (blank > 0 ? setConfirming(true) : void send())}
          disabled={busy}
        >
          {busy ? 'Submitting' : 'Submit section'}
        </PrimaryButton>
      )}
    </div>
  );
}
