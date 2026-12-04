'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { speechErrorText } from '@/lib/lessons/voice';

// The parts of the Web Speech API used here; browsers differ, so nothing else is assumed.
interface SpeechResultList {
  length: number;
  [i: number]: { [j: number]: { transcript: string } | undefined } | undefined;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: SpeechResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};
const supports = () => ctor() !== null;

/** True when this browser has speech recognition. False on the server, so the first paint matches. */
export const useSpeechSupported = () => useSyncExternalStore(noop, supports, () => false);

/** Hold-to-talk speech to text. `onSpeech` gets everything heard in this go, interim words included. */
export function useSpeechInput(onSpeech: (spoken: string) => void) {
  const supported = useSpeechSupported();
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const latest = useRef(onSpeech);
  useEffect(() => {
    latest.current = onSpeech;
  });

  const stop = useCallback(() => {
    try {
      rec.current?.stop();
    } catch {
      // Already stopped.
    }
  }, []);

  const start = useCallback(() => {
    const Ctor = ctor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = 'en-IN';
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (e) => {
      let spoken = '';
      for (let i = 0; i < e.results.length; i++) spoken += `${e.results[i]?.[0]?.transcript ?? ''} `;
      if (spoken.trim()) latest.current(spoken);
    };
    r.onerror = (e) => setNotice(speechErrorText(e.error));
    r.onend = () => {
      if (rec.current === r) rec.current = null;
      setListening(false);
    };
    rec.current = r;
    setNotice(null);
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setNotice(speechErrorText('other'));
    }
  }, []);

  useEffect(() => {
    const hide = () => document.hidden && stop();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', stop);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('blur', stop);
      const r = rec.current;
      rec.current = null;
      if (r) {
        r.onresult = r.onerror = r.onend = null;
        try {
          r.abort();
        } catch {
          // Nothing to release.
        }
      }
    };
  }, [stop]);

  return { supported, listening, notice, start, stop };
}
