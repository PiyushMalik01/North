import { describe, it, expect, vi } from 'vitest';
import type { ProgressResponse } from '@/lib/platform/sync';

const pending: Array<(r: ProgressResponse | null) => void> = [];
vi.mock('@/lib/platform/sync', () => ({
  fetchProgress: () => new Promise((resolve) => pending.push(resolve)),
  progressMutate: vi.fn(),
}));

import { useProgressStore } from './progressStore';

const snap = (xp: number) => ({ xp }) as unknown as ProgressResponse;

describe('progress store account switch', () => {
  it('drops a signed-out account response and hydrates the next one', async () => {
    const first = useProgressStore.getState().hydrate('a');
    useProgressStore.getState().clear();
    const second = useProgressStore.getState().hydrate('b');

    pending[0](snap(900)); // the old account answers late
    await first;
    expect(useProgressStore.getState().xp).toBe(0);
    expect(useProgressStore.getState().ownerId).toBe('b');

    pending[1](snap(50));
    await second;
    expect(useProgressStore.getState().xp).toBe(50);
    expect(useProgressStore.getState().loading).toBe(false);
  });
});

describe('progress store in-flight guard', () => {
  it('sends one request for a double-clicked tick', async () => {
    const { progressMutate } = await import('@/lib/platform/sync');
    const mutate = vi.mocked(progressMutate);
    mutate.mockClear();
    mutate.mockResolvedValue(null);
    const { toggleMaterial } = useProgressStore.getState();
    await Promise.all([toggleMaterial('m1'), toggleMaterial('m1')]);
    expect(mutate).toHaveBeenCalledTimes(1);
    await toggleMaterial('m1');
    expect(mutate).toHaveBeenCalledTimes(2);
  });
});
