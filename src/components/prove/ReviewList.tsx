import { Check, X } from 'lucide-react';
import type { AttemptSectionDTO } from '@/lib/assessments/types';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { cn } from '@/lib/utils';
import { SECTION_LABEL } from './TestIntro';

/** Every question again, with what was chosen, the right answer and why. Only sent once the test is graded. */
export function ReviewList({ sections }: { sections: AttemptSectionDTO[] }) {
  return (
    <>
      {sections
        .filter((s) => s.review && s.review.length > 0)
        .map((s) => (
          <Panel key={s.kind} className="space-y-4 p-5">
            <PanelTitle>Review: {SECTION_LABEL[s.kind]}</PanelTitle>
            <ol className="space-y-5">
              {s.review?.map((item, i) => {
                const right = item.chosen !== null && item.chosen === item.correct;
                return (
                  <li key={i} className="space-y-2">
                    <p className="flex items-start gap-2 break-words text-[14px] font-bold leading-[1.45] text-[var(--ink)]">
                      {right ? (
                        <Check size={16} strokeWidth={2.6} className="mt-[2px] shrink-0" aria-hidden />
                      ) : (
                        <X size={16} strokeWidth={2.6} className="mt-[2px] shrink-0" aria-hidden />
                      )}
                      <span>
                        <span className="sr-only">{right ? 'Correct. ' : 'Incorrect. '}</span>
                        {item.prompt}
                      </span>
                    </p>
                    <ul className="space-y-1.5">
                      {item.options.map((option, j) => (
                        <li
                          key={j}
                          className={cn(
                            'break-words rounded-[12px] border px-3 py-2 text-[13px] leading-[1.5]',
                            j === item.correct
                              ? 'border-[var(--ink)] bg-[var(--panel-2)] font-semibold text-[var(--ink)]'
                              : 'border-[var(--line)] text-[var(--ink-2)]'
                          )}
                        >
                          {option}
                          {j === item.correct && <span className="ml-2 text-[11px] font-bold">Correct answer</span>}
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
                      <p className="break-words text-[12.5px] leading-[1.55] text-[var(--ink-2)]">
                        {item.explanation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </Panel>
        ))}
    </>
  );
}
