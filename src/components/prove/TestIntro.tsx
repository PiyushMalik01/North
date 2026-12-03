'use client';

import { useState } from 'react';
import { Clock3 } from 'lucide-react';
import type { AssessmentSummary, SectionKind } from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from './PrimaryButton';

export const SECTION_LABEL: Record<SectionKind, string> = {
  QUIZ: 'Quiz',
  RAPID_FIRE: 'Rapid fire',
  REASONING: 'Written explanation',
  CODING: 'Coding challenge',
};

const SECTION_BLURB: Record<SectionKind, string> = {
  QUIZ: 'Untimed multiple choice. Take your time.',
  RAPID_FIRE: 'Multiple choice against the clock. It starts only when you press start.',
  REASONING: 'Explain the idea in your own words. A reviewer or the grader reads it.',
  CODING: 'Write a short program. Run it on the sample tests as often as you like, then submit once.',
};

interface TestIntroProps {
  summary: AssessmentSummary;
  /** Names of the skills still to finish, or null when the skill is open. */
  blockers: string[] | null;
  /** The skill tree has not arrived, so whether the skill is open is not known yet. */
  checking: boolean;
  resuming: boolean;
  onStart: () => Promise<boolean>;
}

export function TestIntro({ summary, blockers, checking, resuming, onStart }: TestIntroProps) {
  const [busy, setBusy] = useState(false);
  const locked = blockers !== null;
  const hasCoding = summary.sections.some((s) => s.kind === 'CODING');
  const total = summary.sections.reduce((sum, s) => sum + s.weight, 0);

  const start = async () => {
    setBusy(true);
    const ok = await onStart();
    if (!ok) setBusy(false);
  };

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div>
        <PanelTitle>
          {hasCoding ? 'Four' : 'Three'} sections, one pass mark
        </PanelTitle>
        <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-2)]">
          You pass with {summary.passPercent}% or more overall. You can retake the test at any time,
          and your best score is kept.
          {summary.best && ` Your best so far is ${Math.round(summary.best.scorePercent)}%.`}
        </p>
      </div>

      <ol className="space-y-2.5">
        {summary.sections.map((s) => (
          <li key={s.kind}>
            <Panel tone="cream" radius={18} className="flex items-start justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[var(--ink)]">{SECTION_LABEL[s.kind]}</p>
                <p className="mt-0.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
                  {SECTION_BLURB[s.kind]}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
                  {s.timeLimitSec ? <Clock3 size={12} strokeWidth={2.2} /> : null}
                  {s.kind === 'REASONING'
                    ? 'One prompt, 200 to 4000 characters'
                    : s.kind === 'CODING'
                      ? 'One challenge, no clock. Paste is turned off'
                      : `${s.questionCount} questions${s.timeLimitSec ? `, ${s.timeLimitSec} seconds` : ''}`}
                </p>
              </div>
              <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-[var(--ink-2)]">
                {Math.round((s.weight / total) * 100)}% of score
              </span>
            </Panel>
          </li>
        ))}
      </ol>

      <p className="text-[13px] leading-[1.55] text-[var(--ink)]">
        The written explanation counts for {hasCoding ? 'the largest part' : 'half'} of your score. It
        must be typed in your own words: pasting into that box{hasCoding && ' and the code editor'} is
        turned off.
      </p>

      {!summary.hasTest ? (
        <p className="text-[13px] font-semibold text-[var(--ink-2)]">
          This skill has no test yet. Check back soon.
        </p>
      ) : locked ? (
        <p className="text-[13px] font-semibold text-[var(--ink-2)]">
          {blockers.length > 0 ? `Finish ${blockers.join(', ')} first.` : 'Finish the skills before it first.'}
        </p>
      ) : (
        <PrimaryButton onClick={() => void start()} disabled={busy || checking}>
          {busy ? 'Starting' : checking ? 'Checking your skills' : resuming ? 'Resume test' : 'Start test'}
        </PrimaryButton>
      )}
    </Panel>
  );
}
