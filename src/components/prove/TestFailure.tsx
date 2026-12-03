'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/constants';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { PrimaryButton } from './PrimaryButton';
import type { LoadFailure } from './useTestRunner';

const link =
  'inline-block rounded-full bg-[var(--active)] px-5 py-2.5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]';

/** Why the test could not be shown. Only a network or server fault offers a retry. */
export function TestFailure({ why, onRetry }: { why: LoadFailure; onRetry: () => void }) {
  const pathname = usePathname();

  if (why === 'notfound') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>We could not find that skill</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          It may have been renamed or retired. Pick a test from the list instead.
        </p>
        <Link href={ROUTES.PROVE} className={link}>
          Back to skill tests
        </Link>
      </Panel>
    );
  }
  if (why === 'unauthorized') {
    return (
      <Panel className="space-y-3 p-5">
        <PanelTitle>Sign in to take this test</PanelTitle>
        <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
          Your session has ended. Sign in and you will come back here.
        </p>
        <Link href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(pathname)}`} className={link}>
          Sign in
        </Link>
      </Panel>
    );
  }
  return (
    <Panel className="space-y-3 p-5">
      <PanelTitle>The test did not load</PanelTitle>
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        Check your connection and try again.
      </p>
      <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>
    </Panel>
  );
}
