'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useEditorCodeStore } from '@/store/editorCodeStore';
import { NorChat } from './NorChat';
import { NorCodeSwitch } from './NorCodeSwitch';
import { NorPanelHeader } from './NorPanelHeader';
import { faultMessage } from './norFaults';
import { MAX_CODE_CHARS, useNorChat } from './useNorChat';

const STARTERS = [
  'What should I work on next?',
  'How am I doing so far?',
  'Which course is shortest?',
];

export function NorPanel({ onClose }: { onClose: () => void }) {
  const { messages, streaming, loading, clearing, fault, mode, send, stop, clear } = useNorChat();
  // Booleans only, so typing in the editor does not re-render the panel.
  const hasCode = useEditorCodeStore((s) => !!s.code?.source.trim());
  const truncated = useEditorCodeStore((s) => (s.code?.source.length ?? 0) > MAX_CODE_CHARS);
  const [includeCode, setIncludeCode] = useState(true);

  /** The code as it is at the moment of sending, if the learner allows it. */
  const codeToSend = () => (hasCode && includeCode ? useEditorCodeStore.getState().code : null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const notice = faultMessage(fault, hasCode && includeCode);

  return (
    <motion.div
      role="dialog"
      aria-label="Nor, the North assistant"
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.21, 0.6, 0.35, 1] }}
      className="flex h-[min(72vh,580px)] w-[min(calc(100vw-28px),392px)] flex-col overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--panel)] shadow-2xl"
    >
      <NorPanelHeader
        mode={mode}
        canClear={messages.length > 0}
        clearing={clearing}
        onClear={() => void clear()}
        onClose={onClose}
      />
      <NorChat
        messages={messages}
        streaming={streaming}
        disabled={clearing || loading}
        autoFocus
        placeholder="Ask Nor"
        onSend={(text) => send(text, codeToSend())}
        onStop={stop}
        empty={
          loading ? (
            <p role="status" className="text-[13px] text-[var(--text-muted)]">
              Loading your conversation...
            </p>
          ) : (
            <div className="flex h-full flex-col justify-end">
              <p className="text-[13.5px] leading-[1.55] text-[var(--text-secondary)]">
                Ask about your progress or the catalog. Nor answers from your real data, and says so
                when it does not know something.
              </p>
              <div className="mt-3 flex flex-col items-start gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s, codeToSend())}
                    className="rounded-full border border-[var(--border-hover)] px-3 py-1.5 text-left text-[12.5px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-2)]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )
        }
        footer={
          notice && (
            <p
              role="status"
              className="mt-3 rounded-[12px] bg-[var(--surface-2)] px-3 py-2 text-[12.5px] leading-[1.5] text-[var(--text-secondary)]"
            >
              {notice}
            </p>
          )
        }
        aboveComposer={
          <>
            {mode === 'ASSESSMENT' && (
              <p className="mb-2 text-[11.5px] leading-[1.4] text-[var(--text-muted)]">
                A test is open, so Nor gives hints, not answers.
              </p>
            )}
            {hasCode && <NorCodeSwitch on={includeCode} truncated={truncated} onChange={setIncludeCode} />}
          </>
        }
      />
    </motion.div>
  );
}
