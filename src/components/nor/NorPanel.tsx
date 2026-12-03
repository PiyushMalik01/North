'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, RotateCcw, Square, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNorChat, type NorFault } from './useNorChat';

const STARTERS = [
  'What should I work on next?',
  'How am I doing so far?',
  'Which course is shortest?',
];

/**
 * Strip the markdown emphasis a model reaches for out of habit.
 *
 * The panel renders plain text on purpose, so an unrendered `**bold**` would
 * show its asterisks. The prompt asks for plain text; this is the backstop for
 * when the model does it anyway.
 */
function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$)/g, '$1$2');
}

/** Every fault gets a sentence that is true and tells you what to do. */
function faultMessage(fault: NorFault): string | null {
  switch (fault) {
    case 'offline':
      return 'Nor is not connected to an AI provider yet. An admin can set one up in /admin/ai.';
    case 'signed-out':
      return 'Your session ended. Sign in again to keep chatting.';
    case 'rate-limited':
      return 'That is a lot of questions at once. Give it a minute and try again.';
    case 'too-long':
      return 'That message is too long. Shorten it and try again.';
    case 'failed':
      return 'That did not go through. Try again in a moment.';
    default:
      return null;
  }
}

export function NorPanel({ onClose }: { onClose: () => void }) {
  const { messages, streaming, fault, send, stop, reset } = useNorChat();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Follow the stream, but only the log scrolls; the page behind must not move.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function submit(text: string) {
    setDraft('');
    void send(text);
  }

  const notice = faultMessage(fault);
  const empty = messages.length === 0;

  return (
    <motion.div
      role="dialog"
      aria-label="Nor, the North assistant"
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.21, 0.6, 0.35, 1] }}
      className="flex w-[min(calc(100vw-28px),392px)] flex-col overflow-hidden rounded-[20px]"
      style={{
        height: 'min(72vh, 580px)',
        background: 'var(--panel)',
        border: '1px solid var(--line)',
        boxShadow: '0 18px 48px rgba(27, 25, 23, 0.18)',
      }}
    >
      <header
        className="flex shrink-0 items-center gap-3 px-4 py-3"
        style={{ borderBottom: '1px solid var(--line)' }}
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-[10px] text-[13px] font-extrabold"
          style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          aria-hidden="true"
        >
          n
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-bold leading-tight text-[var(--ink)]">nor</span>
          <span className="block text-[11.5px] leading-tight text-[var(--ink-3)]">
            reads your real progress
          </span>
        </span>

        {!empty && (
          <button
            type="button"
            onClick={reset}
            aria-label="Start a new conversation"
            className="flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors hover:bg-[var(--panel-2)]"
            style={{ color: 'var(--ink-2)' }}
          >
            <RotateCcw size={15} strokeWidth={2.2} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Nor"
          className="flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors hover:bg-[var(--panel-2)]"
          style={{ color: 'var(--ink-2)' }}
        >
          <X size={16} strokeWidth={2.2} />
        </button>
      </header>

      <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
        {empty ? (
          <div className="flex h-full flex-col justify-end">
            <p className="text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
              Ask about your progress or the catalog. Nor answers from your real data, and says so
              when it does not know something.
            </p>
            <div className="mt-3 flex flex-col items-start gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submit(s)}
                  className="rounded-full px-3 py-1.5 text-left text-[12.5px] font-semibold transition-colors hover:bg-[var(--panel-2)]"
                  style={{ border: '1px solid var(--line-2)', color: 'var(--ink)' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {messages.map((m) => (
              <li
                key={m.id}
                className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className="max-w-[86%] whitespace-pre-wrap rounded-[14px] px-3 py-2 text-[13.5px] leading-[1.55]"
                  style={
                    m.role === 'user'
                      ? { background: 'var(--active)', color: 'var(--active-fg)' }
                      : { background: 'var(--panel-2)', color: 'var(--ink)' }
                  }
                >
                  {plain(m.content) || (
                    <span className="inline-flex gap-1 py-1" aria-label="Nor is typing">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            background: 'var(--ink-3)',
                            animation: `norBlink 1.1s ${i * 0.16}s infinite ease-in-out`,
                          }}
                        />
                      ))}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {notice && (
          <p
            role="status"
            className="mt-3 rounded-[12px] px-3 py-2 text-[12.5px] leading-[1.5]"
            style={{ background: 'var(--panel-2)', color: 'var(--ink-2)' }}
          >
            {notice}
          </p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
        className="flex shrink-0 items-end gap-2 px-3 py-3"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <label htmlFor="nor-input" className="sr-only">
          Message Nor
        </label>
        <textarea
          id="nor-input"
          ref={inputRef}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends; Shift+Enter is a newline, as in every chat app.
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit(draft);
            }
          }}
          placeholder="Ask Nor"
          className="max-h-28 min-h-[38px] flex-1 resize-none rounded-[12px] px-3 py-2 text-[13.5px] leading-[1.5] outline-none"
          style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
        />
        {streaming ? (
          <button
            type="button"
            onClick={stop}
            aria-label="Stop generating"
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px]"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            <Square size={13} strokeWidth={2.6} fill="currentColor" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send"
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] transition-opacity disabled:opacity-35"
            style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          >
            <ArrowUp size={17} strokeWidth={2.6} />
          </button>
        )}
      </form>
    </motion.div>
  );
}
