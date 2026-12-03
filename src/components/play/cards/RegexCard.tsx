'use client';

import { useRef, useState } from 'react';
import type { RegexPayload, RegexReveal } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { onControl, useCalm, useCardKeys } from './hooks';
import { CardTitle, CodeBlock, Explain, FOCUS, PRIMARY, SECONDARY, read } from './parts';
import type { CardProps } from './types';

const show = (text: string) => `"${text}"`;

/** REGEX: which of these strings does the pattern match? */
export function RegexCard({ payload, calm, locked, reveal, onRespond }: CardProps) {
  const checklist = useCalm(calm);
  const card = read<RegexPayload>(payload, (p) => Array.isArray(p.strings) && typeof p.pattern === 'string');
  const answer = read<RegexReveal>(reveal, (r) => Array.isArray(r.strings));
  const [at, setAt] = useState(0);
  const [matches, setMatches] = useState<string[]>([]);
  const sent = useRef(false);
  const [shut, setShut] = useState(false);
  const total = card?.strings.length ?? 0;

  function send(ids: string[]) {
    if (sent.current || locked) return;
    sent.current = true;
    setShut(true);
    onRespond({ matches: ids });
  }
  function say(match: boolean) {
    const s = card?.strings[at];
    if (checklist || !s || sent.current || locked) return;
    const next = match ? [...matches, s.id] : matches;
    setMatches(next);
    if (at + 1 >= total) send(next);
    else setAt(at + 1);
  }
  function toggle(id: string) {
    if (!locked && !shut) setMatches(matches.includes(id) ? matches.filter((m) => m !== id) : [...matches, id]);
  }
  useCardKeys((e) => {
    const k = e.key.toLowerCase();
    if (k === 'm' || (e.key === 'Enter' && !onControl(e))) say(true);
    else if (e.key === 'ArrowRight') say(false);
    else return;
    e.preventDefault();
  });

  if (!card) return <p className="text-[15px] font-semibold">This card is not available yet.</p>;
  const s = card.strings[at];
  const busy = locked || shut;

  return (
    <div>
      <CardTitle>{card.label}</CardTitle>
      <CodeBlock code={`/${card.pattern}/${card.flags}`} label="Pattern" />
      {!answer && !checklist && s && (
        <>
          <p className="mt-3 text-[13px] text-[var(--ink-2)]">String {at + 1} of {total}. Does the pattern match it?</p>
          <CodeBlock code={show(s.text)} label="String" className="mt-1.5 whitespace-pre-wrap break-all" />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" aria-disabled={busy} onClick={() => say(true)} className={PRIMARY}>Match (M)</button>
            <button type="button" aria-disabled={busy} onClick={() => say(false)} className={SECONDARY}>Pass (Right arrow)</button>
          </div>
        </>
      )}
      {!answer && checklist && (
        <>
          <p className="mt-3 text-[13px] text-[var(--ink-2)]">Tick every string the pattern matches.</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {card.strings.map((str) => (
              <li key={str.id}>
                <label className={cn('flex min-h-11 items-center gap-3 rounded-[10px] border border-[var(--line)] bg-[var(--panel-2)] px-3 text-[var(--ink)]', FOCUS, 'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--active)]')}>
                  <input type="checkbox" checked={matches.includes(str.id)} disabled={busy} onChange={() => toggle(str.id)} className="size-5 shrink-0 accent-[var(--active)]" />
                  <span className="min-w-0 whitespace-pre-wrap break-all font-mono text-[12.5px]">{show(str.text)}</span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" aria-disabled={busy} onClick={() => send(matches)} className={cn(PRIMARY, 'mt-4')}>Check my answers</button>
        </>
      )}
      {!answer && busy && <p role="status" className="mt-3 text-[13px] text-[var(--ink-2)]">Checking...</p>}
      {answer && (
        <>
          <ul className="mt-3 flex flex-col gap-1.5">
            {answer.strings.map((r) => {
              const text = card.strings.find((x) => x.id === r.id)?.text ?? '';
              const said = matches.includes(r.id);
              return (
                <li key={r.id} className="rounded-[10px] border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--ink)]">
                  <span className="whitespace-pre-wrap break-all font-mono text-[12.5px]">{show(text)}</span>
                  <span className="block text-[var(--ink-2)]">
                    {r.match ? 'Match' : 'No match'}. {said === r.match ? 'You got it.' : `You said ${said ? 'match' : 'no match'}.`}
                  </span>
                </li>
              );
            })}
          </ul>
          <Explain>{answer.explanation}</Explain>
        </>
      )}
    </div>
  );
}
