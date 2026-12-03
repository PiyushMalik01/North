'use client';

import { useEffect, useRef, useState } from 'react';
import { isTyping } from '../keys';
import { cn } from '@/lib/utils';
import type { ChoicePayload, ChoiceReveal, EchoResponse, JsonValue } from '@/lib/play/types';
import type { CardProps } from './types';

const CONFIDENCE: { value: EchoResponse['confidence']; label: string; key: string }[] = [
  { value: 'sure', label: 'Sure', key: 's' },
  { value: 'think', label: 'Think so', key: 't' },
  { value: 'guess', label: 'Guess', key: 'g' },
];

function asChoice(payload: JsonValue): ChoicePayload | null {
  const p = payload as Partial<ChoicePayload> | null;
  return p && typeof p.prompt === 'string' && Array.isArray(p.options) ? (p as ChoicePayload) : null;
}

function asReveal(reveal: JsonValue | null): ChoiceReveal | null {
  const r = reveal as Partial<ChoiceReveal> | null;
  return r && typeof r.answerIndex === 'number' ? (r as ChoiceReveal) : null;
}

/** QUIZ and ECHO: pick one of the options. An echo then asks how sure you are. */
function ChoiceCard({ payload, locked, reveal, onRespond, echo }: CardProps & { echo: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const choice = asChoice(payload);
  const answer = asReveal(reveal);
  const count = choice?.options.length ?? 0;

  function pick(i: number) {
    if (locked || i >= count || (!echo && picked !== null)) return;
    if (echo) setPicked(i);
    else {
      setPicked(i);
      onRespond({ choice: i });
    }
  }

  function sure(confidence: EchoResponse['confidence']) {
    if (!locked && picked !== null) onRespond({ choice: picked, confidence });
  }

  // One listener for the life of the card; `latest` always holds this render's handlers.
  const latest = useRef({ pick, sure, count });
  useEffect(() => {
    latest.current = { pick, sure, count };
  });
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    heading.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
      const { pick, sure, count } = latest.current;
      const n = Number(e.key);
      if (n >= 1 && n <= count) pick(n - 1);
      const level = CONFIDENCE.find((c) => c.key === e.key.toLowerCase());
      if (echo && level) sure(level.value);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [echo]);

  if (!choice) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  return (
    <div>
      <p
        ref={heading}
        tabIndex={-1}
        className="text-[17px] font-bold leading-snug text-[var(--ink)] outline-none"
      >
        {choice.prompt}
      </p>
      <ol className="mt-4 flex flex-col gap-2.5">
        {choice.options.map((option, i) => {
          const right = answer?.answerIndex === i;
          const wrong = answer !== null && picked === i && !right;
          return (
            <li key={i}>
              <button
                type="button"
                aria-disabled={locked}
                aria-pressed={picked === i}
                onClick={() => pick(i)}
                className={cn(
                  'flex min-h-11 w-full items-start gap-3 rounded-[14px] border px-3.5 py-2.5 text-left text-[14px]',
                  'text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
                  'border-[var(--line)] bg-[var(--panel-2)] not-aria-disabled:hover:border-[var(--active)]',
                  picked === i && 'border-[var(--active)] ring-2 ring-[var(--active)]',
                  right && 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]',
                  wrong && 'opacity-70'
                )}
              >
                <span className="mt-px text-[12px] font-bold opacity-70">{i + 1}</span>
                <span className="min-w-0 break-words">{option}</span>
                {right && <span className="ml-auto text-[12px] font-bold">Right answer</span>}
                {wrong && <span className="ml-auto text-[12px] font-bold">Your pick</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {echo && picked !== null && !answer && (
        <div className="mt-4" role="group" aria-label="How sure are you?">
          <p className="mb-2 text-[12.5px] font-semibold text-[var(--ink-2)]">
            How sure are you? Choosing sends your answer.
          </p>
          <div className="flex flex-wrap gap-2">
            {CONFIDENCE.map((c) => (
              <button
                key={c.value}
                type="button"
                disabled={locked}
                onClick={() => sure(c.value)}
                className="min-h-11 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {answer?.explanation && (
        <p className="mt-4 text-[13.5px] leading-[1.55] text-[var(--ink-2)]">{answer.explanation}</p>
      )}
    </div>
  );
}

export function QuizCard(props: CardProps) {
  return <ChoiceCard {...props} echo={false} />;
}

export function EchoCard(props: CardProps) {
  return <ChoiceCard {...props} echo />;
}
