'use client';

import Link from 'next/link';
import { ROUTES } from '@/constants';
import { useStartSitting } from '@/lib/assessments/client';

export const START_BUTTON =
  'inline-flex min-h-[44px] items-center rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:pointer-events-none disabled:opacity-50';

interface StartControlProps {
  /** Set when a sitting is already on the clock: the control resumes it instead of starting another. */
  attemptId: string | null;
  url: string;
  body: unknown;
  label: string;
  /** What it is, for the accessible name: "Start Mock exam: Physics". */
  name: string;
  /** Read the list again after a 409. */
  onConflict?: () => void;
}

/** Start or Resume. One request per press, and the server's refusal shown right under the button. */
export function StartControl({ attemptId, url, body, label, name, onConflict }: StartControlProps) {
  const { start, busy, error } = useStartSitting(onConflict);
  return (
    <div className="space-y-2">
      {attemptId ? (
        <Link
          href={`${ROUTES.CHART_MOCK_ATTEMPT}/${encodeURIComponent(attemptId)}`}
          aria-label={`Resume ${name}`}
          className={START_BUTTON}
        >
          Resume
        </Link>
      ) : (
        <button
          type="button"
          className={START_BUTTON}
          aria-label={`${label} ${name}`}
          disabled={busy}
          onClick={() => void start(url, body)}
        >
          {busy ? 'Starting' : label}
        </button>
      )}
      {error && (
        <p role="alert" className="text-[12.5px] font-semibold leading-[1.5] text-[var(--ink)]">
          {error}
        </p>
      )}
    </div>
  );
}
