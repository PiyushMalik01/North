/** A sitting is one learner opening one challenge in one browser tab; its clock starts then. */
const MAX_SITTING_MS = 6 * 3_600_000;
const PREFIX = 'north-sitting:';
const memory = new Map<string, number>();

/**
 * When this challenge was opened in this sitting (epoch ms, whole). Kept in sessionStorage so a
 * reload keeps the clock, as the tab keeps nothing else about the challenge. A sitting older than
 * the server's 6 hour limit starts over. Every reader calls this, so all see the same start.
 * Browser only.
 */
export function sittingStart(challengeId: string): number {
  const key = PREFIX + challengeId;
  const now = Date.now();
  let start = memory.get(key);
  if (start === undefined) {
    try {
      const stored = Math.trunc(Number(window.sessionStorage.getItem(key)));
      if (Number.isFinite(stored) && stored > 0) start = stored;
    } catch {
      // Storage is blocked: the clock then lives in memory for this page.
    }
  }
  if (start === undefined || start > now || now - start > MAX_SITTING_MS) {
    start = now;
    try {
      window.sessionStorage.setItem(key, String(start));
    } catch {
      // Same: memory still holds it.
    }
  }
  memory.set(key, start);
  return start;
}

/** Forget every sitting clock, for the next learner on this tab. */
export function clearSittings(): void {
  memory.clear();
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(PREFIX)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked: there is nothing stored to forget.
  }
}

/** 4:12 for 252000 ms, 1:05:09 past an hour. */
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const mm = String(Math.floor(s / 60) % 60).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return h > 0 ? `${h}:${mm}:${ss}` : `${Math.floor(s / 60)}:${ss}`;
}
