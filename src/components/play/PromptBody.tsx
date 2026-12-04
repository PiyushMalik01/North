'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ROUTES } from '@/constants';
import { CARDS } from './cards';
import { Clock } from './Clock';
import { Verdict } from './Verdict';
import { STITCH_TYPED_OFF } from '@/lib/play/stitch-messages';
import { describeError } from './api';
import type { PromptPlay, RetryState } from './usePromptSlot';

export const BUTTON =
  'mt-3 min-h-11 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

interface Props {
  play: PromptPlay;
  retry: { state: RetryState; start: () => void };
  onNext: () => void;
  /** Shown when a card cannot be answered and the screen may move on. */
  onSkip?: () => void;
  /** While set, the continue control is disabled and shows this text. */
  pending?: string;
  /** Label for the continue control of a card that pays nothing (Ranked). */
  plain?: string;
  children?: ReactNode;
}

/** The card on screen and everything around it: clock, verdict, errors, the PARSONS retry. */
export function PromptBody({ play, retry, onNext, onSkip, pending, plain, children }: Props) {
  const { slot } = play;
  const opened = slot?.opened;
  const Card = opened ? CARDS[opened.kind] : undefined;
  const error = slot?.error;
  // A typed Stitch answer explains its own 409 (AI off) and 503 (marker down) inside the card.
  const cardSays =
    opened?.kind === 'STITCH' &&
    error?.at === 'answer' &&
    (error.cause.status === 503 ||
      error.cause.status === 429 ||
      (error.cause.status === 409 && error.cause.message === STITCH_TYPED_OFF)) &&
    !!slot?.response && typeof slot.response === 'object' && 'stitch' in slot.response;
  const fault = error && !cardSays ? describeError(error.cause, error.at, !!onSkip) : null;
  const result = slot?.result;
  // A first miss on PARSONS reveals only where it went wrong; a retry reveals the solution.
  const retrying = retry.state.status === 'busy';
  const missed = !!result && !result.correct && opened?.kind === 'PARSONS' && 'firstWrong' in (result.reveal as object);

  return (
    <>
      {opened && !result && <div className="mb-3"><Clock opened={opened} offset={slot.offset ?? 0} /></div>}
      {!opened && !error && <p role="status" className="text-[13px] text-[var(--ink-2)]">Opening the card...</p>}
      {opened && !Card && <p className="text-[15px] font-semibold text-[var(--ink)]">This card is not available yet.</p>}
      {Card && opened && (
        <div role="group" aria-label="Current card">
          <Card
            key={slot.id}
            payload={opened.payload}
            calm={opened.calm}
            locked={!!slot.sending || !!result}
            reveal={result?.reveal ?? null}
            failed={error?.at === 'answer' ? { status: error.cause.status, message: error.cause.message } : null}
            onRespond={(r) => void play.respond(r)}
          />
        </div>
      )}
      {result && (
        <Verdict result={result} onNext={onNext} busy={retrying || !!pending} busyText={pending} plain={plain} />
      )}
      {missed && <RetryControl {...retry} />}
      {fault && (
        <div role="alert" className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">
          <p>{fault.text}</p>
          {error?.cause.status === 401 && (
            <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
          )}
          {fault.retry && (
            <button type="button" onClick={error?.at === 'open' ? play.retryOpen : play.retryAnswer} className={BUTTON}>
              Try again
            </button>
          )}
        </div>
      )}
      {onSkip && !result && <button type="button" onClick={onSkip} className={BUTTON}>Skip this card</button>}
      {children}
    </>
  );
}

function RetryControl({ state, start }: { state: RetryState; start: () => void }) {
  if (state.status === 'gone')
    return <p role="status" className="mt-3 text-[13px] font-semibold text-[var(--ink-2)]">There is no retry for this card.</p>;
  const failed = state.status === 'failed' ? describeError(state.error, 'issue') : null;
  return (
    <div className="mt-3">
      <button
        type="button"
        aria-disabled={state.status === 'busy'}
        onClick={() => state.status !== 'busy' && start()}
        className="min-h-11 rounded-full border border-[var(--line)] bg-[var(--panel-2)] px-5 text-[13px] font-bold text-[var(--ink)] aria-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        Try once more, no clock
      </button>
      {failed && <p role="alert" className="mt-2 text-[13px] font-semibold text-[var(--ink)]">{failed.text}</p>}
    </div>
  );
}
