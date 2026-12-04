/**
 * Signed one-click unsubscribe links. The token binds a user to a skill with
 * an HMAC over AUTH_SECRET, so the link works without a session and cannot be
 * forged for anyone else.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error('AUTH_SECRET is not set');
  return s;
}

export function unsubscribeToken(userId: string, nodeId: string): string {
  return createHmac('sha256', secret())
    .update(`newsletter-unsubscribe:${userId}:${nodeId}`)
    .digest('base64url');
}

export function verifyUnsubscribe(userId: string, nodeId: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(userId, nodeId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(appUrl: string, userId: string, nodeId: string): string {
  const q = new URLSearchParams({ u: userId, n: nodeId, t: unsubscribeToken(userId, nodeId) });
  return `${appUrl.replace(/\/$/, '')}/api/newsletter/unsubscribe?${q}`;
}
