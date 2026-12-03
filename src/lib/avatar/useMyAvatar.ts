'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** The signed-in user's built avatar, shared by every place that shows it.
 *  `undefined` while unknown, `null` when none is built. */
type State = Record<string, string> | null | undefined;

let current: State;
let requested = false;
const listeners = new Set<() => void>();

function publish(next: State) {
  current = next;
  listeners.forEach((l) => l());
}

/** Called by the builder after a save so the rest of the app updates at once. */
export const setMyAvatar = (next: Record<string, string> | null) => publish(next);

export function useMyAvatar(enabled: boolean): State {
  useEffect(() => {
    if (!enabled || requested) return;
    requested = true;
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((p: { avatar?: Record<string, string> | null } | null) => publish(p?.avatar ?? null))
      .catch(() => {
        requested = false;
      });
  }, [enabled]);

  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    () => current,
    () => undefined
  );
}
