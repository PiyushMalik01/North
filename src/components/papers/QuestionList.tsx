import { Chip } from '@/components/app/ui/Chip';
import type { PaperQuestion } from '@/lib/papers/client';
import { PlainText } from './parts';

export const letter = (i: number) => String.fromCharCode(65 + i);

/** The answer key for one question: the right option, the explanation and the marking points. */
export function Key({ q }: { q: PaperQuestion }) {
  const options = q.options ?? [];
  return (
    <div className="mt-3 rounded-[14px] bg-[var(--panel-2)] p-3 text-[13px] text-[var(--ink)] print:border print:border-neutral-400 print:bg-transparent">
      {q.kind === 'CHOICE' && typeof q.answerIndex === 'number' && (
        <PlainText className="font-bold">{`Answer: ${letter(q.answerIndex)}. ${options[q.answerIndex] ?? ''}`}</PlainText>
      )}
      {q.explanation && <PlainText className="mt-1.5">{q.explanation}</PlainText>}
      {q.rubric && q.rubric.length > 0 && (
        <>
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">Marking points</p>
          <ul className="mt-1 list-disc pl-5">
            {q.rubric.map((r, i) => (
              <li key={i} className="whitespace-pre-wrap break-words">
                {r}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Read-only questions in order. The same markup is the printed exam sheet. */
export function QuestionList({ questions, showKeys }: { questions: PaperQuestion[]; showKeys: boolean }) {
  return (
    <ol className="flex flex-col gap-5 print:gap-4">
      {questions.map((q, n) => (
        <li key={q.id} className="print:break-inside-avoid">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-extrabold text-[var(--ink)] print:text-black">{`Question ${n + 1}`}</span>
            <Chip>{`${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}</Chip>
            {q.topic && <Chip className="print:hidden">{q.topic.name}</Chip>}
          </div>
          <PlainText className="mt-1.5 text-[14.5px] leading-[1.6] text-[var(--ink)] print:text-black">{q.prompt}</PlainText>
          {q.kind === 'CHOICE' && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {(q.options ?? []).map((o, i) => (
                <li key={i} className="flex gap-2 text-[14px] text-[var(--ink)] print:text-black">
                  <span className="w-5 shrink-0 font-bold">{`${letter(i)}.`}</span>
                  <PlainText className="min-w-0">{o}</PlainText>
                </li>
              ))}
            </ul>
          )}
          {showKeys && <Key q={q} />}
        </li>
      ))}
    </ol>
  );
}
