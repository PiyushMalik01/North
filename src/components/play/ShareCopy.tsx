'use client';

import { useEffect, useRef, useState } from 'react';
import { SECONDARY } from './cards/parts';

/** A Copy button for a share text: it says when it copied, and shows the text to copy by hand when the clipboard is refused. */
export function ShareCopy({ text }: { text: string }) {
  const [copy, setCopy] = useState<'idle' | 'done' | 'manual'>('idle');
  const field = useRef<HTMLTextAreaElement>(null);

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
    <>
      <div className="mt-3 flex flex-wrap items-center gap-3">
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
    </>
  );
}
