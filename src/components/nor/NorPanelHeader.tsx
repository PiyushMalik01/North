'use client';

import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { NorMode } from './useNorChat';

interface NorPanelHeaderProps {
  mode: NorMode;
  canClear: boolean;
  clearing: boolean;
  onClear: () => void;
  onClose: () => void;
}

const ICON_BUTTON =
  'flex h-8 w-8 items-center justify-center rounded-[10px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-40';

/** The title row, the memory line, and the inline confirm for clearing the conversation. */
export function NorPanelHeader({ mode, canClear, clearing, onClear, onClose }: NorPanelHeaderProps) {
  const [confirming, setConfirming] = useState(false);
  const clearRef = useRef<HTMLButtonElement>(null);
  const keptRef = useRef(false);

  // "Keep it" puts focus back on the button that opened the confirm.
  useEffect(() => {
    if (!confirming && keptRef.current) {
      keptRef.current = false;
      clearRef.current?.focus();
    }
  }, [confirming]);

  return (
    <>
      <header className="flex shrink-0 items-center gap-3 px-4 py-3">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[13px] font-extrabold text-[var(--accent-fg)]"
          aria-hidden="true"
        >
          n
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-bold leading-tight text-[var(--text-primary)]">nor</span>
          {mode === 'ASSESSMENT' ? (
            <span className="mt-0.5 inline-block rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold leading-tight text-[var(--text-primary)]">
              Test open: hints only
            </span>
          ) : (
            <span className="block text-[11.5px] leading-tight text-[var(--text-muted)]">
              reads your real progress
            </span>
          )}
        </span>
        {canClear && !confirming && (
          <button
            type="button"
            ref={clearRef}
            onClick={() => setConfirming(true)}
            disabled={clearing}
            aria-label="Clear my conversation with Nor"
            className={ICON_BUTTON}
          >
            <Trash2 size={15} strokeWidth={2.2} />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close Nor" className={ICON_BUTTON}>
          <X size={16} strokeWidth={2.2} />
        </button>
      </header>

      <div className="flex min-h-[34px] shrink-0 items-center gap-2 border-b border-[var(--border-color)] px-4 pb-2 text-[11.5px] text-[var(--text-muted)]">
        {confirming ? (
          <>
            <span className="min-w-0 flex-1 font-semibold text-[var(--text-primary)]">Delete this conversation?</span>
            <button
              type="button"
              autoFocus
              onClick={() => {
                setConfirming(false);
                onClear();
              }}
              className="rounded-full bg-[var(--accent)] px-3 py-1 font-bold text-[var(--accent-fg)]"
            >
              Clear it
            </button>
            <button
              type="button"
              onClick={() => {
                keptRef.current = true;
                setConfirming(false);
              }}
              className="rounded-full border border-[var(--border-hover)] px-3 py-1 font-bold text-[var(--text-primary)]"
            >
              Keep it
            </button>
          </>
        ) : (
          <span>remembers this conversation until you clear it</span>
        )}
      </div>
    </>
  );
}
