/**
 * A small fixed-window rate limiter.
 *
 * Counts live in Postgres (`RateLimitWindow`), so every instance of the app
 * shares one budget and a cold start does not reset it. Handlers call
 * `enforce`; sign-in calls `checkShared`.
 *
 * If the database cannot be reached the limiter falls back to the in-process
 * counter (`check`) rather than failing the request or dropping the limit.
 */

import { tooMany } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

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

/** Keys include emails and addresses, so they are bounded before storage. */
const MAX_KEY_LENGTH = 200;

/**
 * Count one hit against the shared window for `key`.
 *
 * A single statement does the read and the write, so two instances hitting the
 * same key at the same moment cannot both read the old count.
 */
export async function checkShared(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const storedKey = key.slice(0, MAX_KEY_LENGTH);
  const now = new Date();
  const fresh = new Date(now.getTime() + windowMs);

  try {
    const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "RateLimitWindow" ("key", "count", "resetAt")
      VALUES (${storedKey}, 1, ${fresh})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitWindow"."resetAt" <= ${now} THEN 1
          ELSE "RateLimitWindow"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitWindow"."resetAt" <= ${now} THEN ${fresh}
          ELSE "RateLimitWindow"."resetAt"
        END
      RETURNING "count", "resetAt"
    `;
    const row = rows[0];

    // Occasionally clear windows that have ended, so the table stays small.
    if (Math.random() < 0.01) {
      void prisma.rateLimitWindow.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
    }

    return {
      ok: row.count <= limit,
      remaining: Math.max(0, limit - row.count),
      resetAt: row.resetAt.getTime(),
    };
  } catch (err) {
    console.error('[rate-limit] shared store unavailable, using the in-process counter', err);
    return check(storedKey, limit, windowMs);
  }
}

/** Throw a 429 when the caller is over budget. Must be awaited. */
export async function enforce(key: string, limit: number, windowMs: number): Promise<void> {
  const result = await checkShared(key, limit, windowMs);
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
