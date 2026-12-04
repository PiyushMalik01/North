import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { findNode } from './service';

async function tree(slug: string, nodeSlug: string) {
  const t = await prisma.skillTree.create({
    data: { slug, name: slug, description: 'test', category: 'Test', published: true },
  });
  const b = await prisma.skillBranch.create({
    data: { treeId: t.id, slug: 'b', name: 'B', description: '' },
  });
  return prisma.skillNode.create({
    data: {
      treeId: t.id,
      branchId: b.id,
      slug: nodeSlug,
      name: nodeSlug,
      description: '',
      estimatedHours: 1,
      difficulty: 'BEGINNER',
    },
  });
}

describe('findNode across skill tracks', () => {
  it('resolves a slug only one track has, without naming the track', async () => {
    const tag = Math.random().toString(36).slice(2, 8);
    const n = await tree(`track-a-${tag}`, `only-${tag}`);
    expect(await findNode(null, `only-${tag}`)).toMatchObject({ id: n.id });
  });

  it('refuses to guess when two tracks share the slug', async () => {
    const tag = Math.random().toString(36).slice(2, 8);
    await tree(`track-b-${tag}`, `shared-${tag}`);
    await tree(`track-c-${tag}`, `shared-${tag}`);
    expect(await findNode(null, `shared-${tag}`)).toBeNull();
    expect(await findNode(null, `shared-${tag}`, `track-c-${tag}`)).not.toBeNull();
  });

  it('never reaches an unpublished track', async () => {
    const tag = Math.random().toString(36).slice(2, 8);
    const n = await tree(`track-d-${tag}`, `hidden-${tag}`);
    await prisma.skillTree.update({ where: { id: n.treeId }, data: { published: false } });
    expect(await findNode(null, `hidden-${tag}`)).toBeNull();
  });
});
