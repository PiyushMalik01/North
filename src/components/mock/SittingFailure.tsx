'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/constants';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from '@/components/prove/PrimaryButton';
import type { SittingFailure as Why } from '@/lib/assessments/useSittingRunner';

const link =
  'inline-flex min-h-[44px] items-center rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

/** Why the sitting could not be shown, and the one next step for each reason. */
export function SittingFailure({ why, onRetry }: { why: Why; onRetry: () => void }) {
  const pathname = usePathname();
  if (why === 'notfound') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>We could not find that sitting</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          It may belong to another account, or it is not a timed sitting. Start one from the mock exams page.
        </p>
        <Link href={ROUTES.CHART_MOCK} className={link}>
          Back to mock exams
        </Link>
      </Panel>
    );
  }
  if (why === 'unauthorized') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>Sign in to carry on</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          Your session has ended. The clock keeps running, so sign in quickly: you will come back here.
        </p>
        <Link href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(pathname)}`} className={link}>
          Sign in
        </Link>
      </Panel>
    );
  }
  if (why === 'busy') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>Too many requests</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          The server asked us to slow down. Wait a minute, then try again. The clock is the server&apos;s and keeps running.
        </p>
        <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>
      </Panel>
    );
  }
  return (
    <Panel className="space-y-3 p-5">
      <PanelTitle>The sitting did not load</PanelTitle>
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        We could not reach the server. Your answers are kept and the clock is the server&apos;s, so check
        your connection and try again.
      </p>
      <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>
    </Panel>
  );
}
