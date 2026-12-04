'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { Clock3 } from 'lucide-react';
import {
  openAssessmentSection,
  submitAssessmentSection,
  type FailKind,
} from '@/lib/platform/sync';
import type {
  AttemptDTO,
  AttemptSectionDTO,
  OpenedSection,
  SectionKind,
} from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from './PrimaryButton';
import { QuestionSection } from './QuestionSection';
import { CodingSection } from './CodingSection';
import { ReasoningSection } from './ReasoningSection';
import { clockOffsetMs } from './deadline';
import { SECTION_LABEL } from './TestIntro';
import { clearStoredAnswers } from './useStoredState';

interface SectionRunnerProps {
  attempt: AttemptDTO;
  spec: AttemptSectionDTO;
  onSettle: (attempt: AttemptDTO, message: string) => void;
  /** Begin a fresh attempt, for when this one has run out of time. */
  onRestart: () => Promise<boolean>;
  /** The attempt moved on without this screen: ask the server where it is now. */
  onRecover: (attemptId: string, kind: FailKind) => Promise<void>;
  /** Timed sittings only: the quiz choices as they change, for autosave. */
  onAnswers?: (kind: SectionKind, answers: (number | null)[]) => void;
}

type Load =
  | { name: 'loading' }
  | { name: 'expired' }
  | { name: 'error' }
  | { name: 'ready'; section: OpenedSection; offsetMs: number };

/**
 * The section being sat. The quiz and the written answer open as soon as they
 * are reached. Rapid fire waits for a press, because opening it starts the
 * clock: unless it was already open, in which case the clock is already running.
 */
export function SectionRunner({ attempt, spec, onSettle, onRestart, onRecover, onAnswers }: SectionRunnerProps) {
  const [load, setLoad] = useState<Load>({ name: 'loading' });
  const [armed, setArmed] = useState(spec.kind !== 'RAPID_FIRE' || spec.opened);
  const [nonce, setNonce] = useState(0);

  const recover = useEffectEvent((kind: FailKind) => void onRecover(attempt.id, kind));

  useEffect(() => {
    if (!armed) return;
    let live = true;
    void openAssessmentSection(attempt.id, spec.kind).then((out) => {
      if (!live) return;
      if (out.ok) {
        setLoad({ name: 'ready', section: out.value, offsetMs: clockOffsetMs(out.value.now, Date.now()) });
      } else if (out.kind === 'expired') setLoad({ name: 'expired' });
      else if (out.kind === 'error') setLoad({ name: 'error' });
      else recover(out.kind);
    });
    return () => {
      live = false;
    };
  }, [armed, attempt.id, spec.kind, nonce]);

  const submit = async (answers: (number | null)[] | string) => {
    const out = await submitAssessmentSection(attempt.id, spec.kind, answers);
    if (out.ok) {
      clearStoredAnswers(attempt.id, spec.kind);
      onSettle(out.value, `${SECTION_LABEL[spec.kind]} submitted`);
      return true;
    }
    if (out.kind === 'expired') setLoad({ name: 'expired' });
    else if (out.kind !== 'error') void onRecover(attempt.id, out.kind);
    // A plain fault leaves the answers on screen and in storage, and the toast says so.
    return out.kind !== 'error';
  };

  if (!armed) {
    return (
      <Panel className="space-y-4 p-5 sm:p-6">
        <PanelTitle>Rapid fire is on the clock</PanelTitle>
        <p className="flex items-center gap-2 text-[13px] leading-[1.55] text-[var(--ink)]">
          <Clock3 size={15} strokeWidth={2.2} className="shrink-0" />
          You get {spec.timeLimitSec} seconds for {spec.questionCount} questions. The clock starts
          the moment you press the button, and it keeps running if you leave the page.
        </p>
        <PrimaryButton onClick={() => setArmed(true)}>Start the clock</PrimaryButton>
      </Panel>
    );
  }

  if (load.name === 'loading') {
    return <p className="text-[13px] font-semibold text-[var(--ink-2)]">Opening {SECTION_LABEL[spec.kind].toLowerCase()}</p>;
  }
  if (load.name === 'expired') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>This attempt has expired</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          Attempts stay open for two hours. Start a new one to carry on.
        </p>
        <PrimaryButton onClick={() => void onRestart()}>Start a new attempt</PrimaryButton>
      </Panel>
    );
  }
  if (load.name === 'error') {
    return (
      <Panel className="space-y-3 p-5">
        <p className="text-[13px] font-semibold text-[var(--ink)]">This section did not open.</p>
        <PrimaryButton
          onClick={() => {
            setLoad({ name: 'loading' });
            setNonce((n) => n + 1);
          }}
        >
          Try again
        </PrimaryButton>
      </Panel>
    );
  }

  if (spec.kind === 'CODING') {
    return (
      <CodingSection
        attemptId={attempt.id}
        section={load.section}
        onSettle={onSettle}
        onRecover={onRecover}
        onExpired={() => setLoad({ name: 'expired' })}
      />
    );
  }
  return spec.kind === 'REASONING' ? (
    <ReasoningSection
      attemptId={attempt.id}
      section={load.section}
      hasCoding={attempt.sections.some((s) => s.kind === 'CODING')}
      onSubmit={submit}
    />
  ) : (
    <QuestionSection
      attemptId={attempt.id}
      section={load.section}
      offsetMs={load.offsetMs}
      onSubmit={submit}
      onChange={onAnswers && ((a) => onAnswers(spec.kind, a))}
    />
  );
}
