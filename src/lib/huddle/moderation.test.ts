import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ai = vi.hoisted(() => ({ isAIConnected: vi.fn(), createJsonCompletion: vi.fn() }));
const db = vi.hoisted(() => ({
  post: { findFirst: vi.fn() },
  report: { createMany: vi.fn() },
}));
vi.mock('@/lib/ai/openai-client', () => ai);
vi.mock('@/lib/prisma', () => ({ prisma: db }));

import { firstPass } from '@/lib/huddle/moderation';

describe('firstPass wait bound', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    ai.isAIConnected.mockResolvedValue(true);
    db.post.findFirst.mockResolvedValue({ title: 't', body: 'b' });
  });
  afterEach(() => vi.useRealTimers());

  it('gives up on a provider that never answers and files nothing', async () => {
    ai.createJsonCompletion.mockReturnValue(new Promise(() => {}));
    const done = firstPass({ postId: 'p1' });
    await vi.advanceTimersByTimeAsync(20_000);
    await expect(done).resolves.toBeUndefined();
    expect(db.report.createMany).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith('[moderation] first pass failed', 'p1', 'Error');
  });
});
