'use client';

import Link from 'next/link';
import { ArrowLeft, PartyPopper } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useLoad } from '@/components/perch/api';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { PrintButton } from '@/components/profile-public/PrintButton';
import type { SprintMisses } from '@/lib/assessments/types';
import { LoadError } from './LoadError';
import { QuestionReview } from './QuestionReview';

/** The "jo galat hua" sheet of a graded sprint: missed questions by topic, printable. */
export default function MissesSheet({ attemptId }: { attemptId: string }) {
  const { data, error, reload } = useLoad<SprintMisses>(`/api/sprint/${encodeURIComponent(attemptId)}/misses`);

  return (
    <Page>
      <Link
        href={ROUTES.CHART_MOCK}
        className="mb-4 flex min-h-[44px] w-fit items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] print:hidden"
      >
        <ArrowLeft size={14} strokeWidth={2.4} aria-hidden />
        All mock exams
      </Link>
      <PageHeader zone="chart" title="What you missed" lead="Your sprint, topic by topic: read these tonight." />

      <div className="max-w-[760px] space-y-4">
        {error ? (
          <LoadError error={error} what="load this sheet" onRetry={reload} />
        ) : !data ? (
          <div className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)] motion-reduce:animate-none" aria-busy="true" />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] font-bold text-[var(--ink)]">
                You scored {data.score} of {data.maxScore}
              </p>
              {data.topics.length > 0 && (
                <div className="print:hidden">
                  <PrintButton />
                </div>
              )}
            </div>
            {data.topics.length === 0 ? (
              <EmptyState
                size="inline"
                icon={PartyPopper}
                hue="mint"
                title="A clean sprint"
                body="You missed nothing, so there is nothing to read back. Try a full mock to test more."
                action={{ label: 'Back to mock exams', href: ROUTES.CHART_MOCK }}
              />
            ) : (
              <>
                <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
                  These topics will come back as recall cards in play, so they get another chance to stick.
                </p>
                {data.topics.map((t) => (
                  <Panel key={t.skillId} as="section" className="space-y-4 p-5 print:break-inside-auto print:border-0 print:p-0">
                    <PanelTitle>
                      {t.name || 'Other topic'}: {t.missed} missed
                    </PanelTitle>
                    <ol className="space-y-5">
                      {t.questions.map((q, i) => (
                        <QuestionReview
                          key={i}
                          number={i + 1}
                          item={{
                            prompt: q.prompt,
                            options: q.options,
                            chosen: q.chosen,
                            correct: q.answerIndex,
                            explanation: q.explanation,
                          }}
                        />
                      ))}
                    </ol>
                  </Panel>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
