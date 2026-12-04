'use client';

import { useEffect, useRef, useState } from 'react';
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
  onListening,
}: {
  text: string;
  disabled: boolean;
  /** The box's new text: what was there before plus what was heard. */
  onTranscript: (next: string) => void;
  /** Tells the text box to go read-only while listening. */
  onListening: (listening: boolean) => void;
}) {
  const base = useRef('');
  // The next click is the echo of a pointer press or a key release already handled.
  const swallow = useRef(false);
  const [held, setHeld] = useState(false);
  const speech = useSpeechInput((spoken) => onTranscript(joinSpeech(base.current, spoken, EXPLAIN_MAX_VOICE)));
  const { supported, listening, notice, start, stop } = speech;

  useEffect(() => {
    onListening(listening);
    if (!listening) setHeld(false);
  }, [listening, onListening]);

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
          swallow.current = true;
          setHeld(true);
          e.currentTarget.setPointerCapture?.(e.pointerId);
          begin();
        }}
        onPointerUp={stop}
        onLostPointerCapture={stop}
        onPointerCancel={() => {
          swallow.current = false;
          stop();
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!KEYS.includes(e.key)) return;
          e.preventDefault();
          if (!e.repeat) {
            setHeld(true);
            begin();
          }
        }}
        onKeyUp={(e) => {
          if (!KEYS.includes(e.key)) return;
          e.preventDefault();
          swallow.current = true;
          stop();
        }}
        onClick={() => {
          // A click after a pointer press or a key release was already handled; any other click is assistive technology.
          if (swallow.current) {
            swallow.current = false;
            return;
          }
          setHeld(false);
          if (listening) stop();
          else begin();
        }}
        className={cn(EXPLAIN_BUTTON, 'min-h-11 touch-none select-none', listening && 'border-[var(--accent)]')}
      >
        {listening ? (held ? 'Listening... release to stop' : 'Listening... select to stop') : 'Hold to talk'}
      </button>
      <p className="mt-1 text-xs text-[var(--text-muted)]">Your browser&apos;s speech service turns your voice into text and may send the audio to its provider. North does not record or keep audio.</p>
      <p role="status" className="mt-1 text-xs text-[var(--text-secondary)]">{notice}</p>
    </div>
  );
}
