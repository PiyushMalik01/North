'use client';

import { useEffect, useRef, useState } from 'react';
import type { OneShotDTO } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { CodeBlock, SECONDARY } from './cards/parts';
import { shareTextOf } from './shareText';

function xpLine(dto: OneShotDTO): string | null {
  if (dto.xp === undefined) return null; // only the reply to the last guess says what was paid
  if (dto.xp > 0) return `+${dto.xp} XP.`;
  return dto.state === 'solved' ? "Solved, but today's practice cap is reached, so this paid 0 XP." : 'No XP for a miss.';
}

/** The share text with its squares readable aloud. */
function ShareLines({ text, guesses }: { text: string; guesses: OneShotDTO['guesses'] }) {
  const [head, ...rest] = text.split('\n');
  const spoken = guesses.map((g, i) => `guess ${i + 1} ${g.correct ? 'right' : 'wrong'}`).join(', ');
  return (
    <p className="mt-3 break-all rounded-[12px] bg-[var(--panel-2)] p-3 font-mono text-[13px] text-[var(--ink)]">
      <span className="block">{head}</span>
      <span role="img" aria-label={spoken} className="block">{rest.join('\n')}</span>
    </p>
  );
}

/** What the learner sees once the puzzle is over: the answer, why, the XP and a text to share. */
export function DailyResult({ dto }: { dto: OneShotDTO }) {
  const text = shareTextOf(dto);
  const [copy, setCopy] = useState<'idle' | 'done' | 'manual'>('idle');
  const field = useRef<HTMLTextAreaElement>(null);
  const xp = xpLine(dto);

  useEffect(() => {
    if (copy === 'manual') field.current?.select();
  }, [copy]);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy('done');
    } catch {
      setCopy('manual'); // no clipboard (or blocked): show the text, selected, to copy by hand
    }
  }

  return (
    <section aria-label="Result" className="mt-4">
      <p className="text-[17px] font-extrabold text-[var(--ink)]">
        {dto.state === 'solved' ? `Solved in ${dto.tries} of ${dto.maxTries}.` : 'Out of guesses.'}
      </p>
      <p className="mt-2 text-[13px] font-semibold text-[var(--ink-2)]">The answer</p>
      <CodeBlock code={dto.output ?? ''} className="mt-1" label="The answer" />
      {dto.explanation && <p className="mt-3 break-words text-[14px] leading-relaxed text-[var(--ink)]">{dto.explanation}</p>}
      {xp && <p className="mt-2 text-[13px] font-semibold text-[var(--ink-2)]">{xp}</p>}
      <ShareLines text={text} guesses={dto.guesses} />
      <div className={cn('mt-3 flex flex-wrap items-center gap-3')}>
        <button type="button" onClick={() => void copyText()} className={SECONDARY}>Copy</button>
        <p role="status" className="text-[13px] font-semibold text-[var(--ink-2)]">
          {copy === 'done' && 'Copied to the clipboard.'}
          {copy === 'manual' && 'Copying is not available here. Copy the text below by hand.'}
        </p>
      </div>
      {copy === 'manual' && (
        <textarea
          ref={field}
          readOnly
          rows={3}
          aria-label="Text to share"
          defaultValue={text}
          className="mt-2 w-full rounded-[12px] border border-[var(--line)] bg-[var(--panel-2)] p-3 font-mono text-[13px] text-[var(--ink)]"
        />
      )}
    </section>
  );
}
