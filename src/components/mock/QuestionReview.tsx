import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReviewItem } from '@/lib/assessments/types';

/** One answered question with what was chosen, the right answer and why. Plain text only: code and line breaks stay as typed. */
export function QuestionReview({ item, number }: { item: ReviewItem; number: number }) {
  const right = item.chosen !== null && item.chosen === item.correct;
  return (
    <li className="space-y-2 break-inside-avoid">
      <p className="flex items-start gap-2 break-words text-[14px] font-bold leading-[1.45] text-[var(--ink)]">
        {right ? (
          <Check size={16} strokeWidth={2.6} className="mt-[2px] shrink-0" aria-hidden />
        ) : (
          <X size={16} strokeWidth={2.6} className="mt-[2px] shrink-0" aria-hidden />
        )}
        <span className="min-w-0 whitespace-pre-wrap">
          <span className="sr-only">{right ? 'Correct. ' : 'Incorrect. '}</span>
          {number}. {item.prompt}
        </span>
      </p>
      <ul className="space-y-1.5">
        {item.options.map((option, j) => (
          <li
            key={j}
            className={cn(
              'whitespace-pre-wrap break-words rounded-[12px] border px-3 py-2 text-[13px] leading-[1.5]',
              j === item.correct
                ? 'border-[var(--ink)] bg-[var(--panel-2)] font-semibold text-[var(--ink)]'
                : 'border-[var(--line)] text-[var(--ink-2)]'
            )}
          >
            {option}
            {j === item.correct && <span className="ml-2 text-[11px] font-bold">Right answer</span>}
            {j === item.chosen && j !== item.correct && (
              <span className="ml-2 text-[11px] font-bold">Your answer</span>
            )}
          </li>
        ))}
      </ul>
      {item.chosen === null && (
        <p className="text-[12px] font-semibold text-[var(--ink-3)]">You did not answer this one.</p>
      )}
      {item.explanation && (
        <p className="whitespace-pre-wrap break-words text-[12.5px] leading-[1.55] text-[var(--ink-2)]">
          {item.explanation}
        </p>
      )}
    </li>
  );
}
