'use client';

import { useCallback, useEffect, useState } from 'react';
import type { StackDTO, StackRecap } from '@/lib/play/types';
import { CARDS } from './cards';
import { PlayError, playRequest } from './api';
import { usePromptSlot, useRetry } from './usePromptSlot';

export type StackLoad =
  | { status: 'loading' }
  | { status: 'failed'; error: PlayError }
  | { status: 'ready'; stack: StackDTO };

/** One Stack played card by card. The server decides everything; this only sequences the calls. */
export function useStackPlayer() {
  const [load, setLoad] = useState<StackLoad>({ status: 'loading' });
  const [tries, setTries] = useState(0);
  const [index, setIndex] = useState(0);
  const [recap, setRecap] = useState<StackRecap | null>(null);
  // A PARSONS retry is played in place of the next step; then the Stack carries on.
  // One found again after a reload is not in the deal's order: the deal already moved past its card.
  const [retryPlay, setRetryPlay] = useState<{ id: string; resumed: boolean } | null>(null);
  const retryId = retryPlay?.id ?? null;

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
  const cardId = retryId ?? card?.promptId;
  const retry = useRetry(cardId, (promptId, resumed) => setRetryPlay({ id: promptId, resumed }), 'stack');
  const { answered } = retry;
  // Nothing is opened (and no clock started) while a retry from before a reload is being found.
  const id = retry.resuming ? undefined : cardId;
  const play = usePromptSlot(id, retryId !== null || playable, (r, answeredId) => {
    if (r.deal?.recap) setRecap(r.deal.recap);
    answered(answeredId);
  });
  const { slot } = play;

  /** Move on from a card that is answered, gone, or not playable. Safe to call twice. */
  const advance = useCallback(() => {
    if (!stack) return;
    const from = index;
    setRetryPlay(null);
    // A retry found again after a reload sits in front of the card the deal is already on.
    if (retryPlay?.resumed) return;
    setIndex((i) => {
      if (i !== from) return i;
      const n = stack.cards.findIndex((c, k) => k > from && c.state !== 'answered');
      return n === -1 ? stack.cards.length : n;
    });
  }, [stack, index, retryPlay]);

  const canNext =
    retry.state.status !== 'busy' &&
    (!!slot?.result || (!!card && !playable && retryId === null) || slot?.error?.cause.status === 404);

  return {
    // Until a retry left open before a reload is found again, the Stack is still dealing.
    load: retry.resuming && load.status === 'ready' ? ({ status: 'loading' } as const) : load,
    reload: () => {
      setLoad({ status: 'loading' });
      setTries((n) => n + 1);
    },
    card,
    playable,
    play,
    retry,
    recap,
    done: stack !== null && index >= stack.cards.length,
    position: stack ? Math.min(index + 1, stack.cards.length) : 0,
    next: () => canNext && advance(),
    canNext,
  };
}
