'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** The signed-in user's built avatar, shared by every place that shows it.
 *  `undefined` while unknown, `null` when none is built. */
type State = Record<string, string> | null | undefined;

let current: State;
let requested = false;
// Set once the builder saves, so a slower first fetch cannot bring the old value back.
let saved = false;
const listeners = new Set<() => void>();

function publish(next: State) {
  current = next;
  listeners.forEach((l) => l());
}

/** Called by the builder after a save so the rest of the app updates at once. */
export function setMyAvatar(next: Record<string, string> | null) {
  saved = true;
  publish(next);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

export function useMyAvatar(enabled: boolean): State {
  useEffect(() => {
    if (!enabled || requested) return;
    requested = true;
    fetch('/api/profile')
      .then((r) => {
        // A failed read is not "no avatar": leave it unknown and let the next mount retry.
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ avatar?: Record<string, string> | null }>;
      })
      .then((p) => {
        if (!saved) publish(p.avatar ?? null);
      })
      .catch(() => {
        requested = false;
      });
  }, [enabled]);

  return useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined
  );
}
