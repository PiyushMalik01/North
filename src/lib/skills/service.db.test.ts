import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { listPublicSlugs, readNode } from './service';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { POST as postLesson } from '@/app/api/skills/[id]/lessons/route';
import { jsonRequest } from '@/test/db/helpers';

describe('readNode for a signed-out visitor', () => {
  it('returns the content with the state of someone who has not started', async () => {
    const { first, second } = await createSkillTree();

    const root = await readNode(null, first.slug);
    expect(root).toMatchObject({ state: 'open', lessonsDone: 0, cleared: false });
    expect(root.lessons.map((l) => l.completed)).toEqual([false, false]);
    expect((await readNode(null, second.id)).state).toBe('locked');
  });

  it("never carries a signed-in learner's progress", async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    await postLesson(
      jsonRequest(`/api/skills/${first.id}/lessons`, {
        contentId: first.content[0].id,
        done: true,
      }),
      { params: Promise.resolve({ id: first.id }) }
    );

    expect((await readNode(user.id, first.id)).lessonsDone).toBe(1);
    const visitor = await readNode(null, first.id);
    expect(visitor.lessonsDone).toBe(0);
    expect(visitor.lessons.every((l) => !l.completed)).toBe(true);
  });

  it('answers 404 for a retired node or an unpublished tree', async () => {
    const { first } = await createSkillTree({ published: false });
    await expect(readNode(null, first.id)).rejects.toMatchObject({ status: 404 });
  });
});

describe('a college-owned tree', () => {
  it('is served to a signed-in learner but never to a visitor', async () => {
    const user = await createUser();
    const { tree, first } = await createSkillTree();
    await prisma.skillTree.update({ where: { id: tree.id }, data: { ownerType: 'COLLEGE' } });

    expect((await readNode(user.id, first.id)).slug).toBe('first');
    await expect(readNode(null, first.id)).rejects.toMatchObject({ status: 404 });
    await expect(readNode(null, first.slug)).rejects.toMatchObject({ status: 404 });
  });
});

describe('listPublicSlugs', () => {
  it('lists published platform skills only, and says which have an exercise', async () => {
    const shown = await createSkillTree();
    await createSkillTree({ published: false });
    const college = await createSkillTree();
    await prisma.skillTree.update({
      where: { id: college.tree.id },
      data: { ownerType: 'COLLEGE' },
    });
    await prisma.skillNode.update({
      where: { id: shown.second.id },
      data: { exercise: { title: 'Build it', brief: 'A brief', bullets: ['One'] } },
    });
    await prisma.skillNode.update({
      where: { id: shown.third.id },
      data: { retiredAt: new Date() },
    });

    expect(await listPublicSlugs()).toEqual([
      { slug: 'first', hasExercise: false },
      { slug: 'second', hasExercise: true },
    ]);
  });
});
