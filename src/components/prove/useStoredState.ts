'use client';

import { useCallback, useState } from 'react';

const PREFIX = 'north-test:';

export const answersKey = (attemptId: string, kind: string) => `${PREFIX}${attemptId}:${kind}`;

/** Forget stored answers: one section's, one attempt's, or everyone's when called with nothing. */
export function clearStoredAnswers(attemptId?: string, kind?: string): void {
  try {
    const start = attemptId ? answersKey(attemptId, kind ?? '') : PREFIX;
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(start)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked: there is nothing stored to forget.
  }
}

/** State that survives an accidental refresh, kept in sessionStorage under `key`. */
export function useStoredState<T>(key: string, initial: T, valid: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.sessionStorage.getItem(key);
      const parsed: unknown = raw === null ? undefined : JSON.parse(raw);
      return valid(parsed) ? parsed : initial;
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage is full or blocked: the answer still lives in the page.
      }
    },
    [key]
  );

  return [value, set] as const;
}
