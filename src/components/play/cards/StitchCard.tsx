'use client';

import { useId, useState } from 'react';
import type { StitchPayload, StitchReveal } from '@/lib/play/types';
import { STITCH_TYPED_OFF } from '@/lib/play/stitch-messages';
import { cn } from '@/lib/utils';
import { RadioRow } from './RadioRow';
import { CardTitle, Explain, FOCUS, PRIMARY, read } from './parts';
import { stitchText } from './stitchText';
import type { CardProps } from './types';

/** STITCH: a wrong claim. Correct it with one of the replies or, when offered, in your own words. */
export function StitchCard({ payload, locked, reveal, failed, onRespond }: CardProps) {
  const id = useId();
  const [reply, setReply] = useState<number | null>(null);
  const [own, setOwn] = useState(false);
  const [raw, setRaw] = useState('');
  const [off, setOff] = useState(false);
  const card = read<StitchPayload>(payload, (p) => typeof p.take === 'string' && Array.isArray(p.replies));
  const answer = read<StitchReveal>(reveal, (r) => typeof r.answerIndex === 'number');
  // The server says typed answers are off: drop to the replies and keep the text where it is.
  const code = failed?.status;
  if (code === 409 && failed?.message === STITCH_TYPED_OFF && own && !off) {
    setOff(true);
    setOwn(false);
  }
  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;

  const typed = stitchText(raw);
  const offered = card.typed && !off;
  const writing = offered && own;
  const done = locked || !!answer;
  const used = writing && code === 429;
  const ready = !done && !used && (writing ? typed.ok : reply !== null);
  const send = () => {
    if (!ready) return;
    onRespond(writing ? { stitch: typed.text } : { reply });
  };

  return (
    <div>
      <CardTitle>Someone says this. Fix it.</CardTitle>
      <blockquote className="mt-3 break-words rounded-[12px] border-l-4 border-[var(--active)] bg-[var(--panel-2)] px-3.5 py-3 text-[14.5px] italic text-[var(--ink)]">
        {card.take}
      </blockquote>

      {offered && !answer && (
        <button
          type="button"
          role="switch"
          aria-checked={own}
          aria-disabled={done}
          onClick={() => !done && setOwn(!own)}
          className={cn('mt-4 flex min-h-11 items-center gap-3 text-[13.5px] font-semibold text-[var(--ink)]', FOCUS)}
        >
          <span aria-hidden className={cn('flex h-6 w-10 items-center rounded-full border border-[var(--line)] px-0.5', own ? 'justify-end bg-[var(--active)]' : 'bg-[var(--panel-2)]')}>
            <span className={cn('size-4 rounded-full', own ? 'bg-[var(--active-fg)]' : 'bg-[var(--ink-2)]')} />
          </span>
          Write your own
        </button>
      )}
      {!offered && off && !answer && (
        <p role="status" className="mt-4 text-[13px] font-semibold text-[var(--ink-2)]">
          Typed answers are off right now. Pick one of the replies.
        </p>
      )}

      {writing && !answer ? (
        <div className="mt-2">
          <label htmlFor={`${id}-own`} className="text-[13px] font-bold text-[var(--ink)]">Your correction</label>
          <textarea
            id={`${id}-own`}
            value={raw}
            rows={5}
            readOnly={done}
            aria-describedby={`${id}-count`}
            onChange={(e) => setRaw(e.target.value)}
            className={cn('mt-1.5 w-full resize-y rounded-[12px] border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[14px] text-[var(--ink)]', FOCUS)}
          />
          <p id={`${id}-count`} className={cn('mt-1 text-[12.5px]', typed.ok ? 'text-[var(--ink-2)]' : 'font-semibold text-[var(--ink)]')}>
            {typed.hint}
          </p>
          {used && !done && (
            <p role="alert" className="mt-2 text-[13px] font-semibold text-[var(--ink)]">
              You have used this hour&apos;s typed corrections. Pick a reply instead.
            </p>
          )}
          {code === 503 && !done && (
            <p role="alert" className="mt-2 text-[13px] font-semibold text-[var(--ink)]">
              The marker is unavailable right now. Your text is kept: send it again, or switch off Write your own and pick a reply.
            </p>
          )}
        </div>
      ) : (
        <fieldset className="mt-3" disabled={done}>
          <legend className="text-[13px] font-bold text-[var(--ink)]">Pick the best reply</legend>
          <div className="mt-2 flex flex-col gap-2">
            {card.replies.map((text, i) => (
              <RadioRow
                key={i}
                name={`${id}-reply`}
                checked={reply === i}
                disabled={done}
                right={answer?.answerIndex === i}
                mine={!!answer && reply === i && answer.answerIndex !== i}
                onPick={() => setReply(i)}
              >
                {text}
              </RadioRow>
            ))}
          </div>
        </fieldset>
      )}

      {!answer && (
        <button type="button" aria-disabled={!ready} onClick={send} className={cn(PRIMARY, 'mt-4')}>
          {locked ? (writing ? 'Marking...' : 'Checking...') : code === 503 && writing ? 'Send again' : 'Send answer'}
        </button>
      )}
      {answer && own && typed.text && (
        <p className="mt-3 whitespace-pre-wrap break-words rounded-[12px] border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[13.5px] text-[var(--ink)]">
          <span className="block text-[12px] font-bold text-[var(--ink-2)]">Your correction</span>
          {typed.text}
        </p>
      )}
      {answer?.feedback && <p className="mt-3 text-[13.5px] font-semibold text-[var(--ink)]">{answer.feedback}</p>}
      {answer && <Explain>{answer.explanation}</Explain>}
    </div>
  );
}
