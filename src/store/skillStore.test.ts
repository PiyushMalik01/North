import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SkillTreeDTO } from '@/lib/skills/types';

const fetchSkillTrees = vi.fn<() => Promise<SkillTreeDTO[] | null>>();
vi.mock('@/lib/platform/sync', () => ({ fetchSkillTrees: () => fetchSkillTrees() }));

import { primaryTree, useSkillStore } from './skillStore';

const tree = (slug: string, kind: SkillTreeDTO['kind'] = 'skill'): SkillTreeDTO => ({
  id: slug,
  slug,
  name: slug,
  description: '',
  kind,
  branches: [],
  nodes: [],
  totals: { nodes: 0, done: 0, cleared: 0 },
});

/** A fetch the test resolves by hand, to control the order responses land in. */
function deferred() {
  let resolve!: (value: SkillTreeDTO[] | null) => void;
  const promise = new Promise<SkillTreeDTO[] | null>((r) => (resolve = r));
  fetchSkillTrees.mockReturnValueOnce(promise);
  return resolve;
}

const slugs = () => useSkillStore.getState().trees.map((t) => t.slug);

beforeEach(() => {
  fetchSkillTrees.mockReset();
  useSkillStore.getState().clear();
});

describe('skill store', () => {
  it('loads the trees for the signed-in account', async () => {
    fetchSkillTrees.mockResolvedValueOnce([tree('web-development')]);
    await useSkillStore.getState().load('ana');
    expect(useSkillStore.getState()).toMatchObject({ ownerId: 'ana', hydrated: true });
    expect(slugs()).toEqual(['web-development']);
  });

  it('drops a response that lands after sign-out', async () => {
    const resolve = deferred();
    const pending = useSkillStore.getState().load('ana');
    useSkillStore.getState().clear();
    resolve([tree('anas-tree')]);
    await pending;
    expect(useSkillStore.getState()).toMatchObject({ ownerId: null, hydrated: false });
    expect(slugs()).toEqual([]);
  });

  it('never shows one account the tree of the one before it', async () => {
    fetchSkillTrees.mockResolvedValueOnce([tree('anas-tree')]);
    await useSkillStore.getState().load('ana');

    const resolve = deferred();
    const pending = useSkillStore.getState().load('ben');
    // Emptied at once, not when the new response arrives.
    expect(slugs()).toEqual([]);
    resolve(null);
    await pending;
    expect(useSkillStore.getState()).toMatchObject({ ownerId: 'ben', loadFailed: true });
    expect(slugs()).toEqual([]);
  });

  it('keeps the newest request when two responses arrive out of order', async () => {
    const first = deferred();
    const second = deferred();
    const a = useSkillStore.getState().load('ana');
    const b = useSkillStore.getState().refresh();
    second([tree('newer')]);
    first([tree('older')]);
    await Promise.all([a, b]);
    expect(slugs()).toEqual(['newer']);
  });

  it('keeps what it had when a refresh fails for the same account', async () => {
    fetchSkillTrees.mockResolvedValueOnce([tree('web-development')]);
    await useSkillStore.getState().load('ana');
    fetchSkillTrees.mockResolvedValueOnce(null);
    await useSkillStore.getState().refresh();
    expect(slugs()).toEqual(['web-development']);
    expect(useSkillStore.getState().loadFailed).toBe(true);
  });
});

describe('primaryTree', () => {
  it('prefers the main skill tree and never falls back to a subject tree', () => {
    expect(primaryTree([tree('dbms', 'subject'), tree('web-development')])?.slug).toBe(
      'web-development'
    );
    expect(primaryTree([tree('dbms', 'subject'), tree('data')])?.slug).toBe('data');
    expect(primaryTree([tree('dbms', 'subject')])).toBeNull();
    expect(primaryTree([])).toBeNull();
  });
});
