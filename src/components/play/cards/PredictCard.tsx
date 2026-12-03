'use client';

import type { PredictPayload, PredictReveal } from '@/lib/play/types';
import { PickOptions } from './PickOptions';
import { CardTitle, CodeBlock, Explain, read } from './parts';
import type { CardProps } from './types';

/** PREDICT: read the code, pick what it prints. */
export function PredictCard({ payload, locked, reveal, onRespond }: CardProps) {
  const card = read<PredictPayload>(payload, (p) => typeof p.code === 'string' && Array.isArray(p.options));
  const answer = read<PredictReveal>(reveal, (r) => typeof r.answerIndex === 'number');
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  return (
    <div>
      <CardTitle>{card.title}</CardTitle>
      <CodeBlock code={card.code} />
      <PickOptions
        options={card.options}
        locked={locked}
        answerIndex={answer?.answerIndex}
        onPick={(choice) => onRespond({ choice })}
      />
      {answer && (
        <>
          <p className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">It prints:</p>
          <CodeBlock code={answer.output} className="mt-1.5" label="Output" />
          <Explain>{answer.explanation}</Explain>
        </>
      )}
    </div>
  );
}
