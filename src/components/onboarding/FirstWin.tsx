'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PromptBody } from '@/components/play/PromptBody';
import { SECONDARY } from '@/components/play/cards/parts';
import { PlayError, describeError, playRequest } from '@/components/play/api';
import { FIRST_WIN_KEY } from '@/components/play/stored';
import { usePromptSlot } from '@/components/play/usePromptSlot';
import type { IssuedPrompt } from '@/lib/play/types';

const NO_RETRY = { state: { status: 'idle' as const }, start: () => undefined };

const read = () => {
  try {
    return window.sessionStorage.getItem(FIRST_WIN_KEY) ?? undefined;
  } catch {
    return undefined;
  }
};
const keep = (id: string | null) => {
  try {
    if (id) window.sessionStorage.setItem(FIRST_WIN_KEY, id);
    else window.sessionStorage.removeItem(FIRST_WIN_KEY);
  } catch {
    // Storage is blocked: the round still plays, it just does not survive a reload.
  }
};

interface Props {
  /** The round was played, or the server says there is none: never offer it again. */
  onUsed: () => void;
  /** Leave for the form. */
  onDone: () => void;
}

/**
 * One short Swipe sort round before the onboarding form. It never blocks: Skip is
 * always there, and any failure is one line and a way on. It sits in a `.napp`
 * card because the card kit uses the app palette, not the public dark and gold one.
 */
export function FirstWin({ onUsed, onDone }: Props) {
  const [id, setId] = useState<string | undefined>(read);
  const [failure, setFailure] = useState<PlayError | null>(null);
  const asked = useRef(false);
  const left = useRef(false);

  const leave = useCallback(() => {
    left.current = true;
    keep(null);
    onUsed();
    onDone();
  }, [onUsed, onDone]);

  useEffect(() => {
    if (id || asked.current) return;
    asked.current = true;
    playRequest<IssuedPrompt>('/api/play/prompts', { kind: 'SWIPE_SORT', firstWin: true })
      .then(({ promptId }) => {
        if (left.current) return; // Skip was pressed while the round was being made
        keep(promptId);
        setId(promptId);
      })
      .catch((e: unknown) => !left.current && setFailure(e as PlayError));
  }, [id]);

  const play = usePromptSlot(id, true, () => {
    keep(null);
    onUsed();
  });
  // A 409 here means the account is already set up: the server will not issue it again.
  const used = failure?.status === 409;

  return (
    <div className="w-full max-w-md self-start overflow-y-auto sm:self-center">
      <div className="napp rounded-[20px] bg-[var(--panel)] p-5 text-[var(--ink)]">
        <h1 className="text-[20px] font-extrabold">Your first win</h1>
        <p className="mt-1 mb-4 text-[13.5px] text-[var(--ink-2)]">A short round, then we set you up. You can skip it.</p>
        {id ? (
          <PromptBody play={play} retry={NO_RETRY} onNext={leave} onSkip={leave} />
        ) : failure ? (
          <div role="alert" className="text-[13.5px] font-semibold">
            <p>{used ? 'The first round is not available for this account.' : describeError(failure, 'issue').text}</p>
            <button type="button" onClick={leave} className={`${SECONDARY} mt-3`}>Continue</button>
          </div>
        ) : (
          <>
            <p role="status" className="text-[13px] text-[var(--ink-2)]">Getting your round...</p>
            <button type="button" onClick={leave} className={`${SECONDARY} mt-3`}>Skip</button>
          </>
        )}
      </div>
    </div>
  );
}
