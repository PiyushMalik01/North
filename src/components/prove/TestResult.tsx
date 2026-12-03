'use client';

import Link from 'next/link';
import { Check, Hourglass } from 'lucide-react';
import { ROUTES } from '@/constants';
import type { AttemptDTO } from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Meter } from '@/components/app/ui/Meter';
import { PrimaryButton } from './PrimaryButton';
import { CodingReview } from './CodingReview';
import { ReviewList } from './ReviewList';
import { SECTION_LABEL } from './TestIntro';

interface TestResultProps {
  attempt: AttemptDTO;
  passPercent: number | null;
  onRetake: () => Promise<boolean>;
}

const backLink =
  'rounded-full bg-[var(--panel-2)] px-5 py-2.5 text-[13px] font-bold text-[var(--ink)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

export function TestResult({ attempt, passPercent, onRetake }: TestResultProps) {
  const graded = attempt.status === 'GRADED';
  const score = Math.round(attempt.scorePercent ?? 0);
  const reasoning = attempt.sections.find((s) => s.kind === 'REASONING');
  const retake = !graded ? false : !attempt.passed || score < 100;

  return (
    <div className="space-y-4">
      {graded ? (
        <Panel tone={attempt.passed ? 'mint' : 'salmon'} className="space-y-4 p-5 sm:p-6">
          <div role="status" aria-live="polite">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] opacity-60">
              {attempt.passed && <Check size={13} strokeWidth={2.6} />}
              {attempt.passed ? 'Passed' : 'Not passed this time'}
            </p>
            <p className="mt-2 text-[38px] font-extrabold leading-none tabular-nums">{score}%</p>
            <p className="mt-2 text-[13px] leading-[1.5] opacity-80">
              {passPercent !== null && `The pass mark is ${passPercent}%. `}
              {attempt.passed
                ? 'This skill now counts as proven.'
                : 'Your best score is kept, so another try cannot cost you anything.'}
            </p>
          </div>
          <Meter value={score} on="ink" caption={passPercent !== null ? `Pass mark ${passPercent}%` : undefined} />
          <Stat value={`+${attempt.xpAwarded}`} unit="xp" label="Earned from this test" />
        </Panel>
      ) : (
        <Panel tone="gold" className="space-y-2 p-5 sm:p-6">
          <div role="status" aria-live="polite">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] opacity-60">
              <Hourglass size={13} strokeWidth={2.4} />
              With a reviewer
            </p>
            <p className="mt-2 text-[20px] font-extrabold leading-tight">
              Your explanation is with a reviewer
            </p>
            <p className="mt-2 text-[13px] leading-[1.55] opacity-80">
              Your score is worked out once they have read it. Nothing is shown before then, so
              you will not see a partial result. Come back to this page or the prove list to see it.
            </p>
          </div>
        </Panel>
      )}

      <Panel className="space-y-3 p-5">
        <PanelTitle>Sections</PanelTitle>
        <ul className="divide-y divide-[var(--line)]">
          {attempt.sections.map((s) => (
            <li key={s.kind} className="flex items-baseline justify-between gap-3 py-2.5 text-[13px]">
              <span className="font-semibold text-[var(--ink)]">{SECTION_LABEL[s.kind]}</span>
              <span className="tabular-nums text-[var(--ink-2)]">
                {graded && s.score !== null
                  ? `${s.score} of ${s.maxScore}`
                  : s.submitted
                    ? 'Submitted'
                    : 'Not submitted'}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      {graded && reasoning?.feedback && (
        <Panel className="space-y-2 p-5">
          <PanelTitle>Feedback on your explanation</PanelTitle>
          <p className="whitespace-pre-line break-words text-[13px] leading-[1.6] text-[var(--ink-2)]">
            {reasoning.feedback}
          </p>
        </Panel>
      )}

      {graded && <CodingReview sections={attempt.sections} />}

      {graded && <ReviewList sections={attempt.sections} />}

      <div className="flex flex-wrap gap-2">
        {retake && <PrimaryButton onClick={() => void onRetake()}>Retake the test</PrimaryButton>}
        <Link href={ROUTES.PROVE} className={backLink}>
          Back to skill tests
        </Link>
      </div>
    </div>
  );
}
