'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { RELIGHT_RUN } from '@/lib/play/rules';
import type { DimNode, IssuedPrompt, PlayToday } from '@/lib/play/types';
import { BUTTON, PromptBody } from '@/components/play/PromptBody';
import { SECONDARY } from '@/components/play/cards/parts';
import { PlayError, describeError, playRequest } from '@/components/play/api';
import { usePromptSlot } from '@/components/play/usePromptSlot';

// A relight card has no PARSONS retry: the control never shows.
const NO_RETRY = { state: { status: 'idle' as const }, start: () => undefined };

/** What the server says about the node after an answer: its run, or null once it is no longer dim. */
type Check = { id: string; run: number | null } | { id: string; failed: true };

/** Relight cards for one dim node, one at a time, through the same one-prompt player as the arcade. */
export function RelightRound({ node, onBack, onChanged }: { node: DimNode; onBack: () => void; onChanged: () => void }) {
  const [cardId, setCardId] = useState<string | null>(null);
  const [error, setError] = useState<PlayError | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const asking = useRef(0);
  const pending = useRef(false);
  // The card on screen: an answer or a check for any other card is dropped.
  const current = useRef<string | null>(null);
  const changed = useRef(onChanged);
  useEffect(() => {
    changed.current = onChanged;
  });

  async function start() {
    if (pending.current) return;
    pending.current = true;
    const mine = ++asking.current;
    current.current = null;
    setCardId(null);
    setCheck(null);
    setError(null);
    try {
      const { promptId } = await playRequest<IssuedPrompt>('/api/play/prompts', {
        kind: 'ECHO',
        skill: node.skillId,
        relight: true,
      });
      if (asking.current !== mine) return;
      current.current = promptId;
      setCardId(promptId);
    } catch (e) {
      if (asking.current === mine) setError(e as PlayError);
    } finally {
      if (asking.current === mine) pending.current = false;
    }
  }
  useEffect(() => {
    void start();
    const token = asking;
    return () => {
      token.current++; // leaving: nothing that is still in flight may land
      pending.current = false;
      current.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one round per node, asked once on mount
  }, []);

  const play = usePromptSlot(cardId ?? undefined, true, (_result, id) => {
    playRequest<PlayToday>('/api/play/today')
      .then((t) => {
        // The list, the Today panel and the map hear of it even if the learner has left this round.
        changed.current();
        if (current.current !== id) return;
        const left = t.dim.find((d) => d.skillId === node.skillId);
        setCheck({ id, run: left ? left.rightInARow : null });
      })
      .catch(() => {
        changed.current();
        if (current.current === id) setCheck({ id, failed: true });
      });
  });

  const result = play.slot?.result;
  const seen = check && check.id === play.slot?.id ? check : null;
  const relit = !!seen && 'run' in seen && seen.run === null;
  const next = () => {
    if (!result || !seen) return;
    if (relit) onBack();
    else void start();
  };
  const fault = error && (error.status === 409 ? { text: error.message, retry: false } : describeError(error, 'issue'));

  return (
    <Panel>
      <h2 className="mb-3 text-[15px] font-extrabold text-[var(--ink)]">{node.name}</h2>
      {!cardId && !error && <p role="status" className="text-[13px] text-[var(--ink-2)]">Getting a card...</p>}
      {fault && (
        <div role="alert" className="text-[13.5px] font-semibold text-[var(--ink)]">
          <p>{fault.text}</p>
          {error?.status === 401 && (
            <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
          )}
          {fault.retry && <button type="button" onClick={() => void start()} className={BUTTON}>Try again</button>}
        </div>
      )}
      {cardId && (
        <PromptBody play={play} retry={NO_RETRY} onNext={next} pending={result && !seen ? 'Checking your progress...' : undefined}>
          {seen && 'failed' in seen && (
            <p role="status" className="mt-3 text-[13px] font-semibold text-[var(--ink-2)]">Could not check your progress.</p>
          )}
          {seen && 'run' in seen && (
            <p role="status" className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">
              {seen.run === null
                ? 'Relit: this skill is no longer dim.'
                : `${seen.run} of ${RELIGHT_RUN} right in a row to relight it.`}
            </p>
          )}
        </PromptBody>
      )}
      <button type="button" onClick={onBack} className={`${SECONDARY} mt-3`}>Back to the list</button>
    </Panel>
  );
}
