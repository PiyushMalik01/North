/** A sitting is one learner opening one challenge in one browser tab; its clock starts then. */
const MAX_SITTING_MS = 6 * 3_600_000;
const memory = new Map<string, number>();

/**
 * When this challenge was opened in this sitting (epoch ms). Kept in sessionStorage so a reload
 * keeps the clock, as the tab keeps nothing else about the challenge. A sitting older than the
 * server's 6 hour limit starts over. Browser only.
 */
export function sittingStart(challengeId: string): number {
  const key = `north-sitting:${challengeId}`;
  const now = Date.now();
  let start = memory.get(key);
  if (start === undefined) {
    try {
      const stored = Number(window.sessionStorage.getItem(key));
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

/** 4:12 for 252000 ms. */
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
