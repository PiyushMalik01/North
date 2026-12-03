'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';

interface NorComposerProps {
  /** Returns false when the message was refused, so the draft is kept. */
  onSend: (text: string) => boolean | void;
  /** Present while a reply is streaming and can be stopped. */
  onStop?: () => void;
  streaming: boolean;
  disabled?: boolean;
  placeholder: string;
  autoFocus?: boolean;
}

/** The message box. Enter sends, Shift+Enter is a newline, as in every chat app. */
export function NorComposer({ onSend, onStop, streaming, disabled, placeholder, autoFocus }: NorComposerProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Disabling the box drops its focus to the page; give it back when it opens again.
  useEffect(() => {
    if (autoFocus && !disabled && (!document.activeElement || document.activeElement === document.body)) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  function submit() {
    if (!draft.trim() || disabled) return;
    if (onSend(draft) !== false) setDraft('');
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2"
    >
      <label htmlFor="nor-input" className="sr-only">
        Message Nor
      </label>
      <textarea
        id="nor-input"
        ref={inputRef}
        rows={1}
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        className="max-h-28 min-h-[38px] min-w-0 flex-1 resize-none rounded-[12px] bg-[var(--surface-2)] px-3 py-2 text-[13.5px] leading-[1.5] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--text-muted)] disabled:opacity-60"
      />
      {streaming && onStop ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop generating"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-2)] text-[var(--text-primary)]"
        >
          <Square size={13} strokeWidth={2.6} fill="currentColor" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={disabled || !draft.trim()}
          aria-label="Send"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--accent)] text-[var(--accent-fg)] transition-opacity disabled:opacity-35"
        >
          <ArrowUp size={17} strokeWidth={2.6} />
        </button>
      )}
    </form>
  );
}
