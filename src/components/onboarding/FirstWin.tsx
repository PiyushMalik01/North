'use client';

import { useEffect, useRef, useState } from 'react';
import { PromptBody } from '@/components/play/PromptBody';
import { SECONDARY } from '@/components/play/cards/parts';
import { PlayError, describeError, playRequest } from '@/components/play/api';
import { usePromptSlot } from '@/components/play/usePromptSlot';
import type { IssuedPrompt } from '@/lib/play/types';

const NO_RETRY = { state: { status: 'idle' as const }, start: () => undefined };

interface Props {
  /** The round was played or skipped, or the server has none for this account: never offer it again. */
  onUsed: () => void;
  /** Leave for the form. */
  onDone: () => void;
}

/**
 * One short Swipe sort round before the onboarding form. It never blocks: Skip is
 * always there. The server hands back the same unanswered round when asked again,
 * so a reload just asks again; a 409 means there is none (played, or onboarded),
 * so the learner goes straight on. Any other failure is one line and a way on that
 * does not use the round up, so a later visit can offer it again. It sits in a
 * `.napp` card because the card kit uses the app palette, not the public one.
 */
export function FirstWin({ onUsed, onDone }: Props) {
  const [id, setId] = useState<string | undefined>();
  const [failure, setFailure] = useState<PlayError | null>(null);
  const asked = useRef(false);
  const left = useRef(false);

  /** `used` false leaves without marking the account (a transient failure). */
  function leave(used = true) {
    left.current = true;
    if (used) onUsed();
    onDone();
  }

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    playRequest<IssuedPrompt>('/api/play/prompts', { kind: 'SWIPE_SORT', firstWin: true })
      .then(({ promptId }) => !left.current && setId(promptId)) // Skip may have been pressed meanwhile
      .catch((e: unknown) => {
        if (left.current) return;
        const error = e as PlayError;
        if (error.status === 409) leave();
        else setFailure(error);
      });
    // Once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const play = usePromptSlot(id, true, onUsed);

  return (
    <div className="w-full max-w-md self-stretch overflow-y-auto">
      <div className="napp rounded-[20px] bg-[var(--panel)] p-5 text-[var(--ink)]">
        <h1 className="text-[20px] font-extrabold">Your first win</h1>
        <p className="mt-1 mb-4 text-[13.5px] text-[var(--ink-2)]">A short round, then we set you up. You can skip it.</p>
        {id ? (
          <PromptBody play={play} retry={NO_RETRY} onNext={() => leave()} onSkip={() => leave()} />
        ) : failure ? (
          <div role="alert" className="text-[13.5px] font-semibold">
            <p>{describeError(failure, 'issue').text}</p>
            <button type="button" onClick={() => leave(false)} className={`${SECONDARY} mt-3`}>Continue</button>
          </div>
        ) : (
          <>
            <p role="status" className="text-[13px] text-[var(--ink-2)]">Getting your round...</p>
            <button type="button" onClick={() => leave()} className={`${SECONDARY} mt-3`}>Skip</button>
          </>
        )}
      </div>
    </div>
  );
}
