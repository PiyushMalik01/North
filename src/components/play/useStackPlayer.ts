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
  const [retryId, setRetryId] = useState<string | null>(null);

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
  const id = retryId ?? card?.promptId;
  const play = usePromptSlot(id, retryId !== null || playable, (r) => r.deal?.recap && setRecap(r.deal.recap));
  const retry = useRetry(id, setRetryId);
  const { slot } = play;

  /** Move on from a card that is answered, gone, or not playable. Safe to call twice. */
  const advance = useCallback(() => {
    if (!stack) return;
    const from = index;
    setRetryId(null);
    setIndex((i) => {
      if (i !== from) return i;
      const n = stack.cards.findIndex((c, k) => k > from && c.state !== 'answered');
      return n === -1 ? stack.cards.length : n;
    });
  }, [stack, index]);

  const canNext = !!slot?.result || (!!card && !playable && retryId === null) || slot?.error?.cause.status === 404;

  return {
    load,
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
