/**
 * A small fixed-window rate limiter.
 *
 * This is an in-process counter, so on a multi-instance deployment each
 * instance enforces its own share of the budget. That is a deliberate
 * trade-off: it removes the "unlimited free LLM proxy" and "signup flood"
 * classes of abuse without adding a Redis dependency. Swap `hits` for a
 * shared store when the platform runs more than one instance.
 */

import { tooMany } from '@/lib/api/errors';

interface Window {
  count: number;
  resetAt: number;
}

const hits = new Map<string, Window>();

/** Drop expired windows so the map cannot grow without bound. */
function sweep(now: number): void {
  if (hits.size < 5_000) return;
  for (const [key, win] of hits) {
    if (win.resetAt <= now) hits.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

export function check(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const win = hits.get(key);
  if (!win || win.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowMs };
    hits.set(key, fresh);
    return { ok: true, remaining: limit - 1, resetAt: fresh.resetAt };
  }

  win.count += 1;
  return { ok: win.count <= limit, remaining: Math.max(0, limit - win.count), resetAt: win.resetAt };
}

/** Throw a 429 when the caller is over budget. */
export function enforce(key: string, limit: number, windowMs: number): void {
  const result = check(key, limit, windowMs);
  if (!result.ok) {
    const seconds = Math.ceil((result.resetAt - Date.now()) / 1000);
    throw tooMany(`Too many requests. Try again in ${seconds}s.`);
  }
}

/**
 * A stable-ish caller identity for anonymous endpoints.
 * Prefer a user id when there is a session; fall back to the forwarded IP.
 */
export function callerKey(req: Request, userId?: string | null): string {
  if (userId) return `u:${userId}`;
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  return `ip:${ip}`;
}

/** Test seam — clears all windows. */
export function reset(): void {
  hits.clear();
}
