'use client';

import { useEffect, useState } from 'react';
import { PlayError, fetchRoast, type RoastDTO } from '@/components/play/api';

type State = { status: 'loading' } | { status: 'done'; roast: RoastDTO } | { status: 'failed'; text: string };

/** What to tell the learner for a failed roast; a 409 carries the server's own sentence. */
export function faultText(status: number, message = ''): string {
  if (status === 409 && message && message !== 'http') return message;
  if (status === 404) return 'This submission is gone, so there is nothing to roast.';
  if (status === 429) return 'Too many roasts in a short time. Wait a while, then try again.';
  if (status === 401) return 'Your session ended. Sign in again to carry on.';
  if (status === 0) return 'Could not reach North. Check your connection and try again.';
  return 'Could not roast this one right now. Try again later.';
}

/**
 * The roast of one passed submission, shown under its row. It fetches once when it
 * mounts; closing or opening another row unmounts it, so a late answer is dropped.
 */
export function RoastPanel({ submissionId, onClose }: { submissionId: string; onClose: () => void }) {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let live = true;
    fetchRoast(submissionId).then(
      (roast) => live && setState({ status: 'done', roast }),
      (e: unknown) =>
        live &&
        setState({
          status: 'failed',
          text: e instanceof PlayError ? faultText(e.status, e.message) : faultText(0),
        })
    );
    return () => {
      live = false;
    };
  }, [submissionId]);

  return (
    <section
      aria-label="Roast"
      className="mt-2 w-full basis-full rounded-xl border border-[var(--line)] bg-[var(--panel-2)] p-3 text-[13px] text-[var(--ink)]"
    >
      {state.status === 'loading' && <p role="status">Reading your code...</p>}
      {state.status === 'failed' && <p role="alert">{state.text}</p>}
      {state.status === 'done' && (
        <>
          {state.roast.clean && (
            <p className="font-semibold">{state.roast.note ?? 'Nothing to roast. This is tidy, readable code.'}</p>
          )}
          {!state.roast.clean && state.roast.note && <p className="text-[var(--ink-2)]">{state.roast.note}</p>}
          <ul className="flex flex-col gap-2.5">
            {state.roast.lines.map((l) => (
              <li key={`${l.rule}-${l.line}`} className="min-w-0 break-words">
                <span className="font-bold">Line {l.line}</span>: {l.roast}
                <span className="mt-0.5 block text-[var(--ink-2)]">Fix: {l.fix}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-3 min-h-11 rounded-full border border-[var(--line)] px-4 text-[12.5px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        Close roast
      </button>
    </section>
  );
}
