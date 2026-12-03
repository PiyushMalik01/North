'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clockOffsetMs } from '@/components/prove/deadline';
import type {
  AnswerResult,
  JsonValue,
  OpenedPrompt,
  StackDTO,
  StackRecap,
} from '@/lib/play/types';
import { CARDS } from './cards';
import { PlayError, playRequest } from './api';

/** Everything the player knows about the card on screen. */
interface Slot {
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

export type StackLoad =
  | { status: 'loading' }
  | { status: 'failed'; error: PlayError }
  | { status: 'ready'; stack: StackDTO };

const promptUrl = (id: string) => `/api/play/prompts/${id}`;

/** One Stack played card by card. The server decides everything; this only sequences the calls. */
export function useStackPlayer() {
  const [load, setLoad] = useState<StackLoad>({ status: 'loading' });
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [recap, setRecap] = useState<StackRecap | null>(null);
  const [openTries, setOpenTries] = useState(0);
  const sending = useRef(false);

  useEffect(() => {
    let live = true;
    playRequest<StackDTO>('/api/play/stack', {})
      .then((stack) => {
        if (!live) return;
        // A reload or a return later lands on the first card not yet answered.
        const first = stack.cards.findIndex((c) => c.state !== 'answered');
        setIndex(first === -1 ? stack.cards.length : first);
        setRecap(stack.recap ?? null);
        setLoad({ status: 'ready', stack });
      })
      .catch((error: unknown) => {
        if (live) setLoad({ status: 'failed', error: error as PlayError });
      });
    return () => {
      live = false;
    };
  }, [tries]);

  const stack = load.status === 'ready' ? load.stack : null;
  const card = stack?.cards[index] ?? null;
  const playable = card !== null && CARDS[card.kind] !== undefined;
  const id = card?.promptId;
  const mine = slot && slot.id === id ? slot : null;

  // A slow answer to an earlier card can never land on this one: each call checks its own id.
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
        if (result.deal?.recap) setRecap(result.deal.recap);
        setSlot({ ...base, sending: false, response, result });
      } catch (cause) {
        setSlot({ ...base, sending: false, response, error: { at: 'answer', cause: cause as PlayError } });
      } finally {
        sending.current = false;
      }
    },
    [id, mine]
  );

  /** Move on from a card that is answered, gone, or not playable. Safe to call twice. */
  const next = useCallback(() => {
    if (!stack) return;
    const from = index;
    setIndex((i) => {
      if (i !== from) return i;
      const n = stack.cards.findIndex((c, k) => k > from && c.state !== 'answered');
      return n === -1 ? stack.cards.length : n;
    });
  }, [stack, index]);

  const canNext = !!mine?.result || (!!card && !playable) || mine?.error?.cause.status === 404;

  return {
    load,
    reload: () => {
      setLoad({ status: 'loading' });
      setTries((n) => n + 1);
    },
    card,
    playable,
    slot: mine,
    recap,
    done: stack !== null && index >= stack.cards.length,
    position: stack ? Math.min(index + 1, stack.cards.length) : 0,
    respond,
    retryOpen,
    retryAnswer: () => mine?.response !== undefined && void respond(mine.response),
    next: () => canNext && next(),
    canNext,
  };
}
