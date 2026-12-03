'use client';

import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { EXPIRED, openAssessmentSection, submitAssessmentSection } from '@/lib/platform/sync';
import type {
  AttemptDTO,
  AttemptSectionDTO,
  OpenedSection,
} from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from './PrimaryButton';
import { QuestionSection } from './QuestionSection';
import { ReasoningSection } from './ReasoningSection';
import { SECTION_LABEL } from './TestIntro';

interface SectionRunnerProps {
  attempt: AttemptDTO;
  spec: AttemptSectionDTO;
  onSettle: (attempt: AttemptDTO, message: string) => void;
  /** Begin a fresh attempt, for when this one has run out of time. */
  onRestart: () => Promise<boolean>;
}

type Load = { name: 'loading' } | { name: 'expired' } | { name: 'error' } | { name: 'ready'; section: OpenedSection };

/**
 * The section being sat. The quiz and the written answer open as soon as they
 * are reached. Rapid fire waits for a press, because opening it starts the
 * clock: unless it was already open, in which case the clock is already running.
 */
export function SectionRunner({ attempt, spec, onSettle, onRestart }: SectionRunnerProps) {
  const [load, setLoad] = useState<Load>({ name: 'loading' });
  const [armed, setArmed] = useState(spec.kind !== 'RAPID_FIRE' || spec.opened);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!armed) return;
    let live = true;
    void openAssessmentSection(attempt.id, spec.kind).then((section) => {
      if (!live) return;
      if (section === EXPIRED) setLoad({ name: 'expired' });
      else setLoad(section ? { name: 'ready', section } : { name: 'error' });
    });
    return () => {
      live = false;
    };
  }, [armed, attempt.id, spec.kind, nonce]);

  const submit = async (answers: (number | null)[] | string) => {
    const next = await submitAssessmentSection(attempt.id, spec.kind, answers);
    if (next === EXPIRED) {
      setLoad({ name: 'expired' });
      return true;
    }
    if (next) onSettle(next, `${SECTION_LABEL[spec.kind]} submitted`);
    return next !== null;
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

  return spec.kind === 'REASONING' ? (
    <ReasoningSection attemptId={attempt.id} section={load.section} onSubmit={submit} />
  ) : (
    <QuestionSection attemptId={attempt.id} section={load.section} onSubmit={submit} />
  );
}
