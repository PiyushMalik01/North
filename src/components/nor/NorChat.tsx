'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NorBubble, type ChatMessage } from './NorBubble';
import { NorComposer } from './NorComposer';

export type { ChatMessage };

interface NorChatProps {
  messages: ChatMessage[];
  streaming: boolean;
  onSend: (text: string) => boolean | void;
  onStop?: () => void;
  placeholder: string;
  /** Locks the message box, for example while a conversation is being cleared. */
  disabled?: boolean;
  autoFocus?: boolean;
  /** Shown in place of the log while there are no messages. */
  empty?: ReactNode;
  /** After the last message, inside the scrolling log: option chips, a fault line. */
  footer?: ReactNode;
  /** Between the log and the message box. */
  aboveComposer?: ReactNode;
  /** Replaces the message box, for a conversation that has ended. */
  composer?: ReactNode;
}

/**
 * The one Nor conversation view: a log of turns and a message box. It owns
 * only how a chat looks; the transport (history, mode, option parsing) stays
 * with whoever renders it.
 */
export function NorChat({
  messages,
  streaming,
  onSend,
  onStop,
  placeholder,
  disabled,
  autoFocus,
  empty,
  footer,
  aboveComposer,
  composer,
}: NorChatProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Follow the stream, but only the log scrolls; the page behind must not move.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  const last = messages[messages.length - 1];

  // Say once, for screen readers, that a reply has finished.
  const [announce, setAnnounce] = useState('');
  const [wasStreaming, setWasStreaming] = useState(streaming);
  if (wasStreaming !== streaming) {
    setWasStreaming(streaming);
    setAnnounce(!streaming && last?.role === 'assistant' && last.content ? 'Nor replied' : '');
  }

  return (
    <>
      <p role="status" className="sr-only">
        {announce}
      </p>
      <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          empty
        ) : (
          <ul className="flex flex-col gap-3" aria-label="Conversation with Nor">
            {messages.map((m) => (
              <NorBubble key={m.id} message={m} live={streaming && m === last && m.role === 'assistant'} />
            ))}
          </ul>
        )}
        {footer}
      </div>

      <div className="shrink-0 border-t border-[var(--border-color)] px-3 py-3">
        {composer ?? (
          <>
            {aboveComposer}
            <NorComposer
              onSend={onSend}
              onStop={onStop}
              streaming={streaming}
              disabled={disabled}
              placeholder={placeholder}
              autoFocus={autoFocus}
            />
          </>
        )}
      </div>
    </>
  );
}
