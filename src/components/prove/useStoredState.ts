'use client';

import { useCallback, useState } from 'react';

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
