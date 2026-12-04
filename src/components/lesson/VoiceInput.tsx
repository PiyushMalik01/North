'use client';

import { useEffect, useRef } from 'react';
import { EXPLAIN_MAX_VOICE, joinSpeech } from '@/lib/lessons/voice';
import { cn } from '@/lib/utils';
import { EXPLAIN_BUTTON } from './LessonExplainResult';
import { useSpeechInput } from './useSpeechInput';

const KEYS = [' ', 'Enter'];

/**
 * Hold to talk: pointer or Space/Enter held, or a click to start and another to stop for
 * assistive technology. Renders nothing when the browser has no speech recognition.
 */
export function VoiceInput({
  text,
  disabled,
  onTranscript,
}: {
  text: string;
  disabled: boolean;
  /** The box's new text: what was there before plus what was heard. */
  onTranscript: (next: string) => void;
}) {
  const base = useRef('');
  const pointer = useRef(false);
  const speech = useSpeechInput((spoken) => onTranscript(joinSpeech(base.current, spoken, EXPLAIN_MAX_VOICE)));
  const { supported, listening, notice, start, stop } = speech;

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  if (!supported) return null;
  const begin = () => {
    if (disabled || listening) return;
    base.current = text;
    start();
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-pressed={listening}
        aria-disabled={disabled}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          pointer.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          begin();
        }}
        onPointerUp={stop}
        onPointerCancel={() => {
          pointer.current = false;
          stop();
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!KEYS.includes(e.key)) return;
          e.preventDefault();
          if (!e.repeat) begin();
        }}
        onKeyUp={(e) => {
          if (!KEYS.includes(e.key)) return;
          e.preventDefault();
          stop();
        }}
        onClick={() => {
          // A click that follows a pointer press was already handled; any other click is assistive technology.
          if (pointer.current) {
            pointer.current = false;
            return;
          }
          if (listening) stop();
          else begin();
        }}
        className={cn(EXPLAIN_BUTTON, 'min-h-11 touch-none select-none', listening && 'border-[var(--accent)]')}
      >
        {listening ? 'Listening... release to stop' : 'Hold to talk'}
      </button>
      <p className="mt-1 text-xs text-[var(--text-muted)]">Your browser turns speech into text; no audio is saved.</p>
      <p role="status" className="mt-1 text-xs text-[var(--text-secondary)]">{notice}</p>
    </div>
  );
}
