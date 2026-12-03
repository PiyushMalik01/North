'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardCheck, Lock } from 'lucide-react';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { readAssessmentSummary } from '@/lib/platform/sync';
import type { AssessmentSummary } from '@/lib/assessments/types';
import type { SkillNodeDetail } from '@/lib/skills/types';
import { stateLine, testState, type TestState } from '@/components/prove/testState';

interface SkillTestCtaProps {
  node: SkillNodeDetail;
  signedOut: boolean;
  /** True once the signed-in learner's own state has loaded onto the page. */
  personal: boolean;
}

const LABEL: Partial<Record<TestState['kind'], string>> = {
  new: 'Take the test',
  resume: 'Resume the test',
  waiting: 'See your test',
  passed: 'Retake the test',
  below: 'Retake the test',
};

const button = cn(
  'inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium',
  'border border-[var(--border-color)] text-[var(--text-secondary)]',
  'hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]',
  'transition-colors duration-150'
);

/** One way into the skill's test, saying where the learner stands. Public pages show a sign-in prompt. */
export function SkillTestCta({ node, signedOut, personal }: SkillTestCtaProps) {
  const [nonce, setNonce] = useState(0);
  const [loaded, setLoaded] = useState<{ id: string; summary: AssessmentSummary | null } | null>(null);

  useEffect(() => {
    if (!personal) return;
    let current = true;
    void readAssessmentSummary(node.id).then((out) => {
      if (current) setLoaded({ id: node.id, summary: out.ok ? out.value : null });
    });
    return () => {
      current = false;
    };
  }, [personal, node.id, nonce]);

  if (signedOut) {
    return (
      <Link href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(`/skills/${node.slug}`)}`} className={button}>
        <ClipboardCheck size={13} strokeWidth={2.25} />
        Sign in to take the test
      </Link>
    );
  }

  const summary = personal && loaded?.id === node.id ? loaded.summary : null;
  if (personal && loaded?.id === node.id && !loaded.summary) {
    return (
      <p className="text-[11px] text-[var(--text-muted)]">
        Could not load your test.{' '}
        <button
          type="button"
          onClick={() => {
            setLoaded(null);
            setNonce((n) => n + 1);
          }}
          className="underline underline-offset-2 hover:text-[var(--text-primary)]"
        >
          Retry
        </button>
      </p>
    );
  }
  if (!summary || !summary.hasTest) return null;

  const blockers = node.prerequisites.filter((p) => p.state !== 'done').map((p) => p.name);
  const state = testState(node.state, summary, blockers);
  const label = LABEL[state.kind];

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      {label ? (
        <Link href={`${ROUTES.PROVE_TEST}/${node.slug}`} className={button}>
          <ClipboardCheck size={13} strokeWidth={2.25} />
          {label}
        </Link>
      ) : (
        <span aria-disabled className={cn(button, 'cursor-not-allowed opacity-60')}>
          <Lock size={13} strokeWidth={2.25} />
          Take the test
        </span>
      )}
      <p className="text-[11px] text-[var(--text-muted)]">
        {stateLine(state)}
        {summary.latest?.status === 'GRADED' && state.kind !== 'waiting' && (
          <>
            {' · '}
            <Link
              href={`${ROUTES.PROVE_TEST}/${node.slug}/result`}
              className="underline underline-offset-2 hover:text-[var(--text-primary)]"
            >
              Last result
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
