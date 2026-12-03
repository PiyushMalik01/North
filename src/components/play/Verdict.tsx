'use client';

import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AnswerResult } from '@/lib/play/types';

function xpLine({ xp, practiceXp }: AnswerResult): string {
  if (xp > 0) return `+${xp} XP`;
  return practiceXp.earned >= practiceXp.cap
    ? "Today's practice cap is reached, so this card paid 0 XP."
    : 'This card paid 0 XP.';
}

/** The result of one card, and the one control that moves on. */
export function Verdict({ result, onNext }: { result: AnswerResult; onNext: () => void }) {
  const { practiceXp, combo } = result;
  return (
    <div
      className="mt-4"
      onClick={onNext}
      onTouchStart={(e) => (e.currentTarget.dataset.y = String(e.touches[0].clientY))}
      onTouchEnd={(e) => {
        const from = Number(e.currentTarget.dataset.y);
        if (from - e.changedTouches[0].clientY > 50) onNext();
      }}
    >
      <p role="status" className={cn('text-[17px] font-extrabold', result.correct ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]')}>
        {result.correct ? 'Right' : 'Not quite'}
        {result.late && ' (late)'}
      </p>
      <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">
        {xpLine(result)}
        {' '}Practice today: {practiceXp.earned} of {practiceXp.cap} XP.
        {combo > 0 && ` Combo ${combo}.`}
      </p>
      <button
        type="button"
        aria-label="Continue"
        className="mt-3 flex min-h-11 w-full flex-col items-center justify-center rounded-[14px] bg-[var(--panel-2)] text-[12px] font-semibold text-[var(--ink-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        <ChevronDown size={18} aria-hidden />
        Tap, swipe up or press Enter
      </button>
    </div>
  );
}
