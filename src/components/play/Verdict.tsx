'use client';

import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AnswerResult } from '@/lib/play/types';

function xpLine({ xp, practiceXp, correct }: AnswerResult): string {
  if (xp > 0) return `+${xp} XP.`;
  return correct && practiceXp.earned >= practiceXp.cap
    ? "Today's practice cap is reached, so this card paid 0 XP."
    : 'This card paid 0 XP.';
}

/** The result of one card, and the one control that moves on. */
/** Focus goes to the continue control as soon as the answer is shown. */
export function Verdict({
  result,
  onNext,
  busy = false,
  busyText = 'Getting your retry...',
  plain,
}: {
  result: AnswerResult;
  onNext: () => void;
  busy?: boolean;
  busyText?: string;
  /** A card that pays nothing: no XP or combo lines, and this label on the control. */
  plain?: string;
}) {
  const { practiceXp, combo } = result;
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => go.current?.focus(), []);
  return (
    <div className="mt-4">
      <p role="status" className={cn('text-[17px] font-extrabold', result.correct ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]')}>
        {result.correct ? 'Right' : 'Not quite'}
        {result.late && ' (late)'}
      </p>
      {!plain && (
        <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">
          {xpLine(result)}
          {' '}Practice today: {practiceXp.earned} of {practiceXp.cap} XP.
          {combo > 0 && ` Combo ${combo}.`}
        </p>
      )}
      <button
        type="button"
        ref={go}
        onKeyDown={(e) => e.repeat && e.preventDefault()}
        aria-disabled={busy}
        onClick={() => !busy && onNext()}
        aria-label={plain ?? 'Continue'}
        className="mt-3 flex min-h-11 w-full flex-col items-center justify-center rounded-[14px] bg-[var(--panel-2)] text-[12px] font-semibold text-[var(--ink-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        <ChevronDown size={18} aria-hidden />
        {busy ? busyText : (plain ?? 'Tap here or press Enter')}
      </button>
    </div>
  );
}
