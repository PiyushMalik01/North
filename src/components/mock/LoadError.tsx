'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/constants';
import { PerchError, describe } from '@/components/perch/api';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { START_BUTTON } from './StartControl';

/** A failed read, in words: the next step is signing in for 401, going back for 404/409, trying again otherwise. */
export function LoadError({ error, what, onRetry }: { error: PerchError; what: string; onRetry?: () => void }) {
  const pathname = usePathname();
  const gone = error.status === 404 || error.status === 409;
  return (
    <Panel className="space-y-3 p-5">
      <PanelTitle>That did not load</PanelTitle>
      <p role="alert" className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        {describe(error, what)}
      </p>
      {error.status === 401 ? (
        <Link
          href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(pathname)}`}
          className={START_BUTTON}
        >
          Sign in
        </Link>
      ) : (
        !gone && onRetry && (
          <button type="button" onClick={onRetry} className={START_BUTTON}>
            Try again
          </button>
        )
      )}
    </Panel>
  );
}
