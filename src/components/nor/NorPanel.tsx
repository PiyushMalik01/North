'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useEditorCodeStore } from '@/store/editorCodeStore';
import { NorChat } from './NorChat';
import { NorCodeSwitch } from './NorCodeSwitch';
import { NorPanelHeader } from './NorPanelHeader';
import { faultMessage } from './norFaults';
import { useNorChat } from './useNorChat';

const STARTERS = [
  'What should I work on next?',
  'How am I doing so far?',
  'Which course is shortest?',
];

export function NorPanel({ onClose }: { onClose: () => void }) {
  const { messages, streaming, loading, clearing, fault, mode, send, stop, clear } = useNorChat();
  const snapshot = useEditorCodeStore((s) => s.code);
  const [includeCode, setIncludeCode] = useState(true);

  // Only offer the switch while an editor with something in it is on screen.
  const code = snapshot && snapshot.source.trim() ? snapshot : null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const notice = faultMessage(fault, !!code && includeCode);

  return (
    <motion.div
      role="dialog"
      aria-label="Nor, the North assistant"
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.21, 0.6, 0.35, 1] }}
      className="flex h-[min(72vh,580px)] w-[min(calc(100vw-28px),392px)] flex-col overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--panel)] shadow-[0_18px_48px_rgba(27,25,23,0.18)]"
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
        disabled={clearing}
        autoFocus
        placeholder="Ask Nor"
        onSend={(text) => void send(text, includeCode ? code : null)}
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
                    onClick={() => void send(s, includeCode ? code : null)}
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
            {code && <NorCodeSwitch on={includeCode} onChange={setIncludeCode} />}
          </>
        }
      />
    </motion.div>
  );
}
