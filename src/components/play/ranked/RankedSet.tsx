'use client';

import { useEffect, useState } from 'react';
import { Meter } from '@/components/app/ui/Meter';
import { Panel } from '@/components/app/ui/Panel';
import { PromptBody } from '@/components/play/PromptBody';
import { usePromptSlot } from '@/components/play/usePromptSlot';
import type { RankedState } from '@/lib/play/ranked';

const NO_RETRY = { state: { status: 'idle' } as const, start: () => {} };

interface Props {
  ranked: RankedState;
  /** The tenth answer was seen: read the finished set. */
  onFinished: () => void;
  /** The server refused an answer because the set is closed. */
  onStale: () => void;
}

/**
 * Plays the ten stored prompts in order through the one-prompt player. The
 * position starts from the server's count, so a reload lands on the first
 * unanswered question. There is no clock: a Ranked card is untimed.
 */
export function RankedSet({ ranked, onFinished, onStale }: Props) {
  const total = ranked.promptIds.length;
  const [index, setIndex] = useState(Math.min(ranked.answered, total - 1));
  const play = usePromptSlot(ranked.promptIds[index]);
  const status = play.slot?.error?.cause.status;
  useEffect(() => {
    if (status === 409) onStale();
  }, [status, onStale]);

  const last = index + 1 >= total;
  const next = () => (last ? onFinished() : setIndex(index + 1));

  return (
    <>
      <p className="mb-3 text-[13px] font-semibold text-[var(--ink-2)]">
        You called {ranked.predicted}. That is fixed for this set. No XP is paid for these questions.
      </p>
      <Meter
        value={(index / total) * 100}
        label={`Question ${index + 1} of ${total}`}
        caption="Set progress"
        hue="mint"
        className="mb-3"
      />
      <Panel>
        <PromptBody play={play} retry={NO_RETRY} onNext={next} plain={last ? 'See my result' : 'Next question'} />
      </Panel>
    </>
  );
}
