import Link from 'next/link';
import { ROUTES } from '@/constants';
import type { AttemptDTO } from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import { CodingReview } from '@/components/prove/CodingReview';
import { SECTION_LABEL } from '@/components/prove/TestIntro';
import { SITTING_LABEL, resultKicker } from '@/lib/assessments/sitting';
import { BossOutcome } from './BossOutcome';
import { QuestionReview } from './QuestionReview';

const link =
  'inline-flex min-h-[44px] items-center rounded-full px-5 text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

/** A finished sitting: the score, what it means for its type, then the sections and, where the engine returns it, the review. */
export function SittingResult({ attempt, from }: { attempt: AttemptDTO; from: { branch: string | null; tree: string | null } }) {
  const kicker = resultKicker(attempt);
  const graded = attempt.status === 'GRADED';
  const score = Math.round(attempt.scorePercent ?? 0);
  const type = attempt.type ?? 'MOCK';
  const sprint = type === 'SPRINT';

  return (
    <div className="space-y-4">
      <Panel tone={kicker.tone} className="space-y-4 p-5 sm:p-6">
        <div role="status" aria-live="polite">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] opacity-60">
            {SITTING_LABEL[type]}: {kicker.text}
          </p>
          {graded ? (
            <p className="mt-2 text-[38px] font-extrabold leading-none tabular-nums">{score}%</p>
          ) : (
            <p className="mt-2 text-[13px] leading-[1.55]">
              Your score appears here once every section is marked. Come back to this page in a moment.
            </p>
          )}
          {graded && type === 'BOSS' && (
            <p className="mt-2 text-[13px] leading-[1.5] opacity-80">The pass mark is 70%.</p>
          )}
          {graded && type === 'BOSS' && (
            <BossOutcome attemptId={attempt.id} branch={from.branch} tree={from.tree} passed={attempt.passed === true} />
          )}
          {graded && sprint && (
            <p className="mt-2 text-[13px] leading-[1.5] opacity-80">
              A sprint pays no XP: it shows what to read tonight.
            </p>
          )}
        </div>
        {graded && <Meter value={score} on="ink" caption={`${score}% of the marks`} />}
      </Panel>

      <Panel className="space-y-3 p-5">
        <PanelTitle>Sections</PanelTitle>
        <ul className="divide-y divide-[var(--line)]">
          {attempt.sections.map((s) => (
            <li key={s.kind} className="flex items-baseline justify-between gap-3 py-2.5 text-[13px]">
              <span className="font-semibold text-[var(--ink)]">{SECTION_LABEL[s.kind]}</span>
              <span className="tabular-nums text-[var(--ink-2)]">
                {graded && s.score !== null ? `${s.score} of ${s.maxScore}` : s.submitted ? 'Handed in' : 'Not handed in'}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      {graded && <CodingReview sections={attempt.sections} />}

      {graded &&
        !sprint &&
        attempt.sections
          .filter((s) => s.review && s.review.length > 0)
          .map((s) => (
            <Panel key={s.kind} className="space-y-4 p-5">
              <PanelTitle>Review: {SECTION_LABEL[s.kind]}</PanelTitle>
              <ol className="space-y-5">
                {s.review?.map((item, i) => <QuestionReview key={i} item={item} number={i + 1} />)}
              </ol>
            </Panel>
          ))}

      <div className="flex flex-wrap gap-2">
        {sprint && graded && (
          <Link
            href={`${ROUTES.CHART_SPRINT_MISSES}/${encodeURIComponent(attempt.id)}`}
            className={`${link} bg-[var(--active)] text-[var(--active-fg)]`}
          >
            See what you missed
          </Link>
        )}
        <Link href={ROUTES.CHART_MOCK} className={`${link} bg-[var(--panel-2)] text-[var(--ink)]`}>
          Back to mock exams
        </Link>
        {type === 'BOSS' && (
          <Link href={ROUTES.SKILL_MAP} className={`${link} bg-[var(--panel-2)] text-[var(--ink)]`}>
            Back to the skill map
          </Link>
        )}
      </div>
    </div>
  );
}
