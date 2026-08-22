import { beforeEach, describe, expect, it, vi } from 'vitest';
import { callerKey, check, enforce, reset } from './rate-limit';
import { HttpError } from './errors';

describe('rate limiter', () => {
  beforeEach(() => {
    reset();
    vi.useRealTimers();
  });

  it('allows requests up to the limit and blocks the next one', () => {
    for (let i = 0; i < 3; i += 1) {
      expect(check('k', 3, 60_000).ok).toBe(true);
    }
    expect(check('k', 3, 60_000).ok).toBe(false);
  });

  it('reports how many requests are left', () => {
    expect(check('k', 3, 60_000).remaining).toBe(2);
    expect(check('k', 3, 60_000).remaining).toBe(1);
    expect(check('k', 3, 60_000).remaining).toBe(0);
  });

  it('keeps separate budgets per key', () => {
    check('a', 1, 60_000);
    expect(check('a', 1, 60_000).ok).toBe(false);
    expect(check('b', 1, 60_000).ok).toBe(true);
  });

  it('starts a fresh window once the old one expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-22T00:00:00Z'));
    expect(check('k', 1, 1_000).ok).toBe(true);
    expect(check('k', 1, 1_000).ok).toBe(false);

    vi.setSystemTime(new Date('2026-08-22T00:00:02Z'));
    expect(check('k', 1, 1_000).ok).toBe(true);
  });

  it('enforce throws a 429 with a retry hint once over budget', () => {
    enforce('k', 1, 60_000);
    try {
      enforce('k', 1, 60_000);
      throw new Error('expected enforce to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpError);
      expect((err as HttpError).status).toBe(429);
      expect((err as HttpError).message).toMatch(/try again/i);
    }
  });
});

describe('callerKey', () => {
  const req = (headers: Record<string, string>) =>
    new Request('https://north.test/api/x', { headers });

  it('prefers the user id when there is a session', () => {
    expect(callerKey(req({}), 'user_123')).toBe('u:user_123');
  });

  it('falls back to the first forwarded IP', () => {
    expect(callerKey(req({ 'x-forwarded-for': '203.0.113.5, 70.41.3.18' }))).toBe('ip:203.0.113.5');
  });

  it('uses x-real-ip when there is no forwarded header', () => {
    expect(callerKey(req({ 'x-real-ip': '198.51.100.7' }))).toBe('ip:198.51.100.7');
  });

  it('degrades to a shared bucket rather than throwing when the IP is unknown', () => {
    expect(callerKey(req({}))).toBe('ip:unknown');
  });
});
