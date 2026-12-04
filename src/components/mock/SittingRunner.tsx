'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/constants';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from '@/components/prove/PrimaryButton';
import { SectionRunner } from '@/components/prove/SectionRunner';
import { SECTION_LABEL } from '@/components/prove/TestIntro';
import { sittingLengthSec } from '@/lib/assessments/sitting';
import { useSittingLeft, useSittingRunner } from '@/lib/assessments/useSittingRunner';
import { SittingClock } from './SittingClock';
import { SittingFailure } from './SittingFailure';
import { SittingResult } from './SittingResult';

/** Question text may hold code: keep its line breaks and spacing, as plain text. */
const KEEP_BREAKS = '[&_legend]:whitespace-pre-wrap [&_label>span:last-child]:whitespace-pre-wrap';

/** A timed sitting (mock, sprint or boss) by attempt id: sections in order under one clock, then the result. */
export default function SittingRunner({ id }: { id: string }) {
  const r = useSittingRunner(id);
  const params = useSearchParams();
  const { phase, closing, closeOut } = r;
  const run = phase.name === 'run' ? phase : null;
  const left = useSittingLeft(run?.attempt.deadlineAt ?? null, run?.offsetMs ?? 0);
  const timeUp = run !== null && left === 0;

  useEffect(() => {
    if (timeUp) void closeOut();
  }, [timeUp, closeOut]);

  const attempt = phase.name === 'run' || phase.name === 'result' ? phase.attempt : null;
  const current = run?.attempt.sections.find((s) => !s.submitted);
  const done = run ? run.attempt.sections.filter((s) => s.submitted).length : 0;

  return (
    <Page>
      <Link
        href={ROUTES.CHART_MOCK}
        className="mb-4 flex min-h-[44px] w-fit items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      >
        <ArrowLeft size={14} strokeWidth={2.4} aria-hidden />
        All mock exams
      </Link>
      <PageHeader
        zone="chart"
        title={attempt?.title ?? 'Timed sitting'}
        lead={
          current && run
            ? `Section ${done + 1} of ${run.attempt.sections.length}: ${SECTION_LABEL[current.kind]}. The clock is the server's and keeps running if you leave.`
            : 'One clock for the whole sitting. At zero the quiz answers you have saved are marked. Code counts only if you submit its section first.'
        }
      />
      <p role="status" aria-live="polite" className="sr-only">
        {r.announce}
      </p>

      <div className="max-w-[760px]">
        {phase.name === 'loading' && (
          <p className="text-[13px] font-semibold text-[var(--ink-2)]">Loading your sitting</p>
        )}
        {phase.name === 'fail' && <SittingFailure why={phase.why} onRetry={r.reload} />}
        {phase.name === 'result' && <SittingResult attempt={phase.attempt} from={{ branch: params.get('branch'), tree: params.get('tree') }} />}
        {run && left !== null && (
          <>
            <SittingClock save={r.saveState} left={left} lengthSec={sittingLengthSec(run.attempt.startedAt, run.attempt.deadlineAt ?? run.attempt.startedAt)} />
            {closing || timeUp ? (
              <Panel className="space-y-3 p-5">
                <PanelTitle>Time is up</PanelTitle>
                <p role="status" className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
                  {closing?.stuck
                    ? r.saveState === 'retrying' || r.saveState === 'saving'
                      ? 'Your latest answers have not reached the server yet, and it has not finished marking. Check your connection and try again.'
                      : 'The server has not finished marking yet. Your answers reached it: try again in a moment.'
                    : 'Marking what you saved. Your result appears here in a few seconds. Code you had not submitted is not marked.'}
                </p>
                {closing?.stuck && <PrimaryButton onClick={r.checkAgain}>Try again</PrimaryButton>}
              </Panel>
            ) : current ? (
              <div className={KEEP_BREAKS}>
                <SectionRunner
                  key={`${run.attempt.id}:${current.kind}`}
                  attempt={run.attempt}
                  spec={current}
                  onSettle={r.settle}
                  onRestart={async () => {
                    await r.recover(run.attempt.id, 'conflict');
                    return true;
                  }}
                  onRecover={r.recover}
                  onAnswers={r.onAnswers}
                />
              </div>
            ) : (
              <Panel className="space-y-3 p-5">
                <PanelTitle>Marking your sitting</PanelTitle>
                <PrimaryButton onClick={r.reload}>Check again</PrimaryButton>
              </Panel>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
