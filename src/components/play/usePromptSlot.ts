'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clockOffsetMs } from '@/components/prove/deadline';
import type { AnswerResult, IssuedPrompt, JsonValue, OpenedPrompt } from '@/lib/play/types';
import { PlayError, playRequest } from './api';
import { retryKey } from './stored';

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
  onResult?: (result: AnswerResult, id: string) => void
) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [openTries, setOpenTries] = useState(0);
  // The id being answered: another card's slow answer must never block this one.
  const sending = useRef<string | null>(null);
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
      if (!id || !mine?.opened || sending.current === id || mine.result) return;
      sending.current = id;
      const base = mine;
      // A reply for a card the learner has left must not overwrite the card on screen.
      const put = (next: Slot) => setSlot((s) => (s && s.id === base.id ? next : s));
      put({ ...base, sending: true, response, error: undefined });
      try {
        // A 409 means the server lost the open; opening again is safe and keeps the clock.
        const result = await playRequest<AnswerResult>(promptUrl(id), { action: 'answer', response }).catch(
          async (e: unknown) => {
            if (!(e instanceof PlayError) || e.status !== 409) throw e;
            await playRequest(promptUrl(id), { action: 'open' });
            return playRequest<AnswerResult>(promptUrl(id), { action: 'answer', response });
          }
        );
        resultHook.current?.(result, base.id);
        put({ ...base, sending: false, response, result });
      } catch (cause) {
        put({ ...base, sending: false, response, error: { at: 'answer', cause: cause as PlayError } });
      } finally {
        if (sending.current === base.id) sending.current = null;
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

const read = (key: string) => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the retry still works, it just cannot be picked up after a reload.
  }
};

const askRetry = (of: string) =>
  playRequest<IssuedPrompt>('/api/play/prompts', { kind: 'PARSONS', retryOf: of });

/**
 * The one retry of a missed PARSONS card: asks for a new prompt and hands its id
 * to `onIssued`. A 409 means there is none, so the control goes away. An answer
 * that lands after the learner moved to another card is dropped.
 *
 * The missed card's id is kept in the tab while the retry is open. After a reload,
 * or a reply that never arrived, asking again returns the same unanswered retry,
 * so it is picked up here (`resuming` until that is settled) and `onIssued`
 * hears about it with `resumed` true.
 */
export function useRetry(
  id: string | undefined,
  onIssued: (promptId: string, resumed: boolean) => void,
  screen: 'stack' | 'arcade'
) {
  const key = retryKey(screen);
  const [state, setState] = useState<RetryState & { id?: string }>({ status: 'idle' });
  const [resuming, setResuming] = useState(() => typeof window !== 'undefined' && read(key) !== null);
  const busy = useRef(false);
  const issued = useRef(new Set<string>());
  const latest = useRef({ id, onIssued });
  useEffect(() => {
    latest.current = { id, onIssued };
  });

  useEffect(() => {
    const of = read(key);
    if (!of) return;
    let live = true;
    askRetry(of)
      .then((got) => {
        if (!live) return;
        issued.current.add(got.promptId);
        latest.current.onIssued(got.promptId, true);
      })
      .catch((e: unknown) => {
        if (e instanceof PlayError && e.status === 409) write(key, null);
      })
      .finally(() => live && setResuming(false));
    return () => {
      live = false;
    };
  }, [key]);

  const start = useCallback(async () => {
    if (!id || busy.current) return;
    busy.current = true;
    setState({ status: 'busy', id });
    write(key, id);
    try {
      const got = await askRetry(id);
      issued.current.add(got.promptId);
      if (latest.current.id === id) latest.current.onIssued(got.promptId, false);
    } catch (e) {
      const error = e as PlayError;
      if (error.status === 409) write(key, null);
      setState(error.status === 409 ? { status: 'gone', id } : { status: 'failed', error, id });
    } finally {
      busy.current = false;
    }
  }, [id, key]);

  /** Tell the hook a prompt was answered: if it was a retry, there is nothing left to pick up. */
  const answered = useCallback(
    (promptId: string) => {
      if (issued.current.has(promptId)) write(key, null);
    },
    [key]
  );

  const mine: RetryState = state.id === id ? state : { status: 'idle' };
  return { state: mine, start, answered, resuming };
}
