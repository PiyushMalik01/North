'use client';

import { useId, useState } from 'react';
import type { DuetPayload, DuetReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { RadioRow } from './RadioRow';
import { CardTitle, CodeBlock, Explain, PRIMARY, read } from './parts';
import type { CardProps } from './types';

type Pick = 'a' | 'b';

/** DUET: two versions of a snippet. Pick the one to merge, then say why. */
export function DuetCard({ payload, locked, reveal, onRespond }: CardProps) {
  const id = useId();
  const [pick, setPick] = useState<Pick | null>(null);
  const [reason, setReason] = useState<number | null>(null);
  const card = read<DuetPayload>(payload, (p) => typeof p.a === 'string' && typeof p.b === 'string' && Array.isArray(p.reasons) && p.reasons.length === 3);
  const answer = read<DuetReveal>(reveal, (r) => typeof r.explanation === 'string');
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  const ready = pick !== null && reason !== null && !locked && !answer;
  const done = locked || !!answer;
  const versions: { key: Pick; code: string }[] = [
    { key: 'a', code: card.a },
    { key: 'b', code: card.b },
  ];

  return (
    <div>
      <CardTitle>{card.task}</CardTitle>
      <div className="grid gap-x-3 min-[700px]:grid-cols-2">
        {versions.map((v) => (
          <CodeBlock key={v.key} code={v.code} label={`Version ${v.key.toUpperCase()}`} className="whitespace-pre" />
        ))}
      </div>

      <fieldset className="mt-4" disabled={done}>
        <legend className="text-[13px] font-bold text-[var(--ink)]">Which version would you merge?</legend>
        <div className="mt-2 flex flex-col gap-2">
          {versions.map((v) => (
            <RadioRow
              key={v.key}
              name={`${id}-pick`}
              checked={pick === v.key}
              disabled={done}
              right={answer?.pick === v.key}
              mine={!!answer && pick === v.key && answer.pick !== v.key}
              onPick={() => setPick(v.key)}
            >
              Version {v.key.toUpperCase()}
            </RadioRow>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4" disabled={done}>
        <legend className="text-[13px] font-bold text-[var(--ink)]">Why?</legend>
        <div className="mt-2 flex flex-col gap-2">
          {card.reasons.map((text, i) => (
            <RadioRow
              key={i}
              name={`${id}-reason`}
              checked={reason === i}
              disabled={done}
              right={answer?.reason === i}
              mine={!!answer && reason === i && answer.reason !== i}
              onPick={() => setReason(i)}
            >
              {text}
            </RadioRow>
          ))}
        </div>
      </fieldset>

      {!answer && (
        <button
          type="button"
          aria-disabled={!ready}
          onClick={() => ready && onRespond({ pick, reason })}
          className={cn(PRIMARY, 'mt-4')}
        >
          {locked ? 'Checking...' : 'Send answer'}
        </button>
      )}
      {answer && <Explain>{answer.explanation}</Explain>}
    </div>
  );
}
