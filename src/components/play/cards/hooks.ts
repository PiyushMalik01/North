'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { isTyping } from '../keys';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const m = window.matchMedia(QUERY);
  m.addEventListener('change', onChange);
  return () => m.removeEventListener('change', onChange);
}

/** True when the learner's system asks for less motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}

/** The calm layout: asked for by the learner, or implied by reduced motion. */
export function useCalm(calm: boolean): boolean {
  return useReducedMotion() || calm;
}

/**
 * One window key listener for the life of the card. The handler is read fresh on
 * every key, so it never sees stale state. Held keys and typing are ignored.
 */
export function useCardKeys(handler: (e: KeyboardEvent) => void) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
      latest.current(e);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** True when the key press is the control's own to handle (Enter or Space on a button or link). */
export function onControl(e: KeyboardEvent): boolean {
  return !!(e.target as HTMLElement).closest('button,a');
}

/** Calls `tick` every `ms` while `on`; cleared on unmount and whenever `on` or `ms` change. */
export function useInterval(tick: () => void, ms: number, on: boolean) {
  const latest = useRef(tick);
  useEffect(() => {
    latest.current = tick;
  });
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => latest.current(), ms);
    return () => clearInterval(t);
  }, [ms, on]);
}
