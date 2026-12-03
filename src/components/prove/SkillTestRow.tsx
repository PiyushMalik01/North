'use client';

import Link from 'next/link';
import { Check, Clock3, Lock, RotateCw } from 'lucide-react';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import type { SkillNodeSummary } from '@/lib/skills/types';
import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import type { AssessmentSummary } from '@/lib/assessments/types';
import { actionLabel, stateLine, type TestState } from './testState';

interface SkillTestRowProps {
  node: SkillNodeSummary;
  /** Null while the test is still being read. */
  state: TestState | null;
  summary: AssessmentSummary | null;
  failed: boolean;
  onRetry: () => void;
}

const buttonClass =
  'shrink-0 rounded-full bg-[var(--active)] px-4 py-2 text-[12.5px] font-bold text-[var(--active-fg)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

export function SkillTestRow({ node, state, summary, failed, onRetry }: SkillTestRowProps) {
  const label = state ? actionLabel(state) : null;
  const rapid = summary?.sections.find((s) => s.kind === 'RAPID_FIRE')?.timeLimitSec;

  return (
    <Panel as="article" className="flex w-full flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-[15.5px] font-bold text-[var(--ink)]">{node.name}</h3>
          <p
            className={cn(
              'mt-1 text-[12.5px] leading-[1.45]',
              state?.kind === 'below' ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]'
            )}
          >
            {failed
              ? 'Could not load this test'
              : state
                ? stateLine(state)
                : 'Checking your test'}
          </p>
        </div>
        {state?.kind === 'passed' && (
          <Chip variant="ink" icon={Check}>
            passed
          </Chip>
        )}
        {state?.kind === 'locked' && <Chip icon={Lock}>locked</Chip>}
        {state?.kind === 'waiting' && (
          <Chip variant="solid" hue="gold" icon={Clock3}>
            in review
          </Chip>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-semibold text-[var(--ink-3)]">
          {summary?.hasTest
            ? `Pass mark ${summary.passPercent}%${rapid ? ` · ${rapid}s rapid fire` : ''}`
            : `+${node.xp} xp when proven`}
        </span>
        {failed && (
          <button type="button" onClick={onRetry} className={cn(buttonClass, 'flex items-center gap-1.5')}>
            <RotateCw size={12} strokeWidth={2.4} />
            Retry
          </button>
        )}
        <div className="flex items-center gap-2">
          {summary?.latest?.status === 'GRADED' && state?.kind !== 'waiting' && (
            <Link
              href={`${ROUTES.PROVE_TEST}/${node.slug}/result`}
              className="rounded-full px-3 py-2 text-[12.5px] font-bold text-[var(--ink-2)] underline-offset-2 hover:text-[var(--ink)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
            >
              Last result
              <span className="sr-only"> for {node.name}</span>
            </Link>
          )}
          {label && (
            <Link href={`${ROUTES.PROVE_TEST}/${node.slug}`} className={buttonClass}>
              {label}
              <span className="sr-only"> {node.name}</span>
            </Link>
          )}
        </div>
      </div>
    </Panel>
  );
}
