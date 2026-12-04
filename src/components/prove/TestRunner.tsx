'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useSkillStore, treeOfNode } from '@/store/skillStore';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { SectionRunner } from './SectionRunner';
import { TestFailure } from './TestFailure';
import { SECTION_LABEL, TestIntro } from './TestIntro';
import { TestResult } from './TestResult';
import { useTestRunner } from './useTestRunner';

/** One skill's test, from the intro to the result. Every refresh rebuilds its place from the server. */
export default function TestRunner({ skill, last = false }: { skill: string; last?: boolean }) {
  const { phase, announce, passPercent, name, locked, reload, settle, recover, start } = useTestRunner(
    skill,
    last
  );
  const tree = useSkillStore((s) => treeOfNode(s.trees, skill));
  const node = tree?.nodes.find((n) => n.slug === skill || n.id === skill);
  const hydrated = useSkillStore((s) => s.hydrated || s.loadFailed);
  // The server's refusal counts as locked even when the tree could not name what is missing.
  const blockers =
    node?.state === 'locked' || locked
      ? (node?.prerequisiteIds ?? []).flatMap((id) => {
          const pre = tree?.nodes.find((n) => n.id === id);
          return pre && pre.state !== 'done' ? [pre.name] : [];
        })
      : null;

  const current =
    phase.name === 'run' ? phase.attempt.sections.find((s) => !s.submitted) : undefined;
  const done = phase.name === 'run' ? phase.attempt.sections.filter((s) => s.submitted).length : 0;

  return (
    <Page>
      <Link
        href={ROUTES.PROVE}
        className="mb-4 flex w-fit items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      >
        <ArrowLeft size={14} strokeWidth={2.4} />
        All skill tests
      </Link>
      <PageHeader
        zone="prove"
        title={node || name ? `${node?.name ?? name} test` : 'Skill test'}
        lead={
          current
            ? `Section ${done + 1} of ${phase.name === 'run' ? phase.attempt.sections.length : 3}: ${SECTION_LABEL[current.kind]}`
            : 'Prove the skill with a quiz, a rapid-fire round and a written explanation.'
        }
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

      <div className="max-w-[760px]">
        {phase.name === 'loading' && (
          <p className="text-[13px] font-semibold text-[var(--ink-2)]">Loading your test</p>
        )}
        {phase.name === 'fail' && <TestFailure why={phase.why} onRetry={reload} />}
        {phase.name === 'intro' && (
          <TestIntro
            summary={phase.summary}
            blockers={blockers}
            checking={!hydrated}
            resuming={phase.summary.attempt !== null}
            onStart={start}
          />
        )}
        {phase.name === 'run' && current && (
          <SectionRunner
            key={`${phase.attempt.id}:${current.kind}`}
            attempt={phase.attempt}
            spec={current}
            onSettle={settle}
            onRestart={start}
            onRecover={recover}
          />
        )}
        {phase.name === 'result' && (
          <TestResult attempt={phase.attempt} passPercent={passPercent} onRetake={start} />
        )}
      </div>
    </Page>
  );
}
