'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clockOffsetMs } from '@/components/prove/deadline';
import type { AnswerResult, IssuedPrompt, JsonValue, OpenedPrompt } from '@/lib/play/types';
import { PlayError, playRequest } from './api';

/** Everything the player knows about the card on screen. */
export interface Slot {
  id: string;
  opened?: OpenedPrompt;
  /** Server time minus device time when the card opened. */
  offset?: number;
  sending?: boolean;
  /** Kept so a failed answer can be sent again without asking the learner twice. */
  response?: JsonValue;
  result?: AnswerResult;
  error?: { at: 'open' | 'answer'; cause: PlayError };
}

const promptUrl = (id: string) => `/api/play/prompts/${id}`;

/**
 * One prompt: open it, answer it once, keep the result. The Stack and the arcade
 * both play through this. A slow call for an earlier prompt can never land on
 * this one: each call checks its own id.
 */
export function usePromptSlot(
  id: string | undefined,
  playable = true,
  onResult?: (result: AnswerResult) => void
) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [openTries, setOpenTries] = useState(0);
  const sending = useRef(false);
  const mine = slot && slot.id === id ? slot : null;
  const resultHook = useRef(onResult);
  useEffect(() => {
    resultHook.current = onResult;
  });

  useEffect(() => {
    if (!id || !playable) return;
    let live = true;
    playRequest<OpenedPrompt>(promptUrl(id), { action: 'open' })
      .then((opened) => {
        if (live) setSlot({ id, opened, offset: clockOffsetMs(opened.serverNow, Date.now()) });
      })
      .catch((cause: unknown) => {
        if (live) setSlot({ id, error: { at: 'open', cause: cause as PlayError } });
      });
    return () => {
      live = false;
    };
  }, [id, playable, openTries]);

  const retryOpen = useCallback(() => {
    setSlot(null);
    setOpenTries((n) => n + 1);
  }, []);

  const respond = useCallback(
    async (response: JsonValue) => {
      if (!id || !mine?.opened || sending.current || mine.result) return;
      sending.current = true;
      const base = mine;
      setSlot({ ...base, sending: true, response, error: undefined });
      try {
        // A 409 means the server lost the open; opening again is safe and keeps the clock.
        const result = await playRequest<AnswerResult>(promptUrl(id), { action: 'answer', response }).catch(
          async (e: unknown) => {
            if (!(e instanceof PlayError) || e.status !== 409) throw e;
            await playRequest(promptUrl(id), { action: 'open' });
            return playRequest<AnswerResult>(promptUrl(id), { action: 'answer', response });
          }
        );
        resultHook.current?.(result);
        setSlot({ ...base, sending: false, response, result });
      } catch (cause) {
        setSlot({ ...base, sending: false, response, error: { at: 'answer', cause: cause as PlayError } });
      } finally {
        sending.current = false;
      }
    },
    [id, mine]
  );

  return {
    slot: mine,
    respond,
    retryOpen,
    retryAnswer: () => mine?.response !== undefined && void respond(mine.response),
  };
}

export type PromptPlay = ReturnType<typeof usePromptSlot>;

export type RetryState =
  | { status: 'idle' | 'busy' | 'gone' }
  | { status: 'failed'; error: PlayError };

/**
 * The one retry of a missed PARSONS card: asks for a new prompt and hands its id
 * to `onIssued`. A 409 means there is none, so the control goes away. An answer
 * that lands after the learner moved to another card is dropped.
 */
export function useRetry(id: string | undefined, onIssued: (promptId: string) => void) {
  const [state, setState] = useState<RetryState & { id?: string }>({ status: 'idle' });
  const busy = useRef(false);
  const latest = useRef({ id, onIssued });
  useEffect(() => {
    latest.current = { id, onIssued };
  });

  const start = useCallback(async () => {
    if (!id || busy.current) return;
    busy.current = true;
    setState({ status: 'busy', id });
    try {
      const issued = await playRequest<IssuedPrompt>('/api/play/prompts', { kind: 'PARSONS', retryOf: id });
      if (latest.current.id === id) latest.current.onIssued(issued.promptId);
    } catch (e) {
      const error = e as PlayError;
      setState(error.status === 409 ? { status: 'gone', id } : { status: 'failed', error, id });
    } finally {
      busy.current = false;
    }
  }, [id]);

  const mine: RetryState = state.id === id ? state : { status: 'idle' };
  return { state: mine, start };
}
