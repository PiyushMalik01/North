'use client';

import { Chip } from '@/components/app/ui/Chip';
import { cn } from '@/lib/utils';
import type { PaperQuestion } from '@/lib/papers/client';
import type { AnswerValue } from '@/lib/papers/logic';
import { PlainText } from './parts';
import { letter } from './QuestionList';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

/** One question being answered: radios for a choice, a textarea for a written answer. */
export function QuestionField({
  q,
  n,
  value,
  onChange,
  onBlur,
}: {
  q: PaperQuestion;
  n: number;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue, immediate: boolean) => void;
  onBlur: () => void;
}) {
  const head = (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-[13px] font-extrabold text-[var(--ink)]">{`Question ${n}`}</span>
      <Chip>{`${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}</Chip>
      {q.topic && <Chip>{q.topic.name}</Chip>}
    </span>
  );
  const prompt = <PlainText className="mt-1.5 text-[14.5px] leading-[1.6] text-[var(--ink)]">{q.prompt}</PlainText>;

  return (
    <li id={`q-${q.id}`} tabIndex={-1} className={cn('scroll-mt-24 rounded-[24px] border border-[var(--line)] bg-[var(--panel)] p-[18px]', FOCUS)}>
      {q.kind === 'CHOICE' ? (
        <fieldset>
          <legend className="w-full">
            {head}
            {prompt}
          </legend>
          <div role="radiogroup" className="mt-3 flex flex-col gap-2">
            {(q.options ?? []).map((o, i) => (
              <label
                key={i}
                className={cn(
                  'flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[14px] border border-[var(--line-2)] px-3 py-2.5 text-[14px] text-[var(--ink)] has-[:checked]:border-[var(--active)] has-[:checked]:bg-[var(--panel-2)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--active)]'
                )}
              >
                <input
                  type="radio"
                  name={q.id}
                  checked={value === i}
                  onChange={() => onChange(i, true)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--active)]"
                />
                <span className="min-w-0 whitespace-pre-wrap break-words">
                  <span className="font-bold">{`${letter(i)}. `}</span>
                  {o}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <div>
          <label htmlFor={`a-${q.id}`} className="block">
            {head}
            {prompt}
          </label>
          <textarea
            id={`a-${q.id}`}
            value={typeof value === 'string' ? value : ''}
            maxLength={5000}
            rows={6}
            onChange={(e) => onChange(e.target.value, false)}
            onBlur={onBlur}
            className={cn(
              'mt-3 w-full resize-y rounded-[14px] border border-[var(--line-2)] bg-[var(--panel-2)] p-3 text-[14px] text-[var(--ink)]',
              FOCUS
            )}
          />
        </div>
      )}
    </li>
  );
}
