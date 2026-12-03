import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { HttpError } from './errors';
import { checkShared, enforce } from './rate-limit';

describe('shared rate limiter', () => {
  it('allows hits up to the limit and blocks the next one', async () => {
    for (let i = 0; i < 3; i += 1) {
      expect((await checkShared('k', 3, 60_000)).ok).toBe(true);
    }
    const blocked = await checkShared('k', 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('keeps the count in the database, not in this process', async () => {
    await checkShared('stored', 5, 60_000);
    await checkShared('stored', 5, 60_000);
    const row = await prisma.rateLimitWindow.findUniqueOrThrow({ where: { key: 'stored' } });
    expect(row.count).toBe(2);
  });

  it('counts each key on its own', async () => {
    await checkShared('a', 1, 60_000);
    expect((await checkShared('a', 1, 60_000)).ok).toBe(false);
    expect((await checkShared('b', 1, 60_000)).ok).toBe(true);
  });

  it('starts a new window once the old one has ended', async () => {
    await prisma.rateLimitWindow.create({
      data: { key: 'old', count: 99, resetAt: new Date(Date.now() - 1_000) },
    });
    const result = await checkShared('old', 3, 60_000);
    expect(result.ok).toBe(true);
    expect(result.remaining).toBe(2);
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });

  it('does not lose hits that arrive at the same moment', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => checkShared('burst', 10, 60_000))
    );
    expect(results.filter((r) => r.ok)).toHaveLength(10);
  });

  it('enforce throws a 429 with a retry hint once over budget', async () => {
    await enforce('e', 1, 60_000);
    const error = await enforce('e', 1, 60_000).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(429);
    expect((error as HttpError).message).toMatch(/try again/i);
  });
});
