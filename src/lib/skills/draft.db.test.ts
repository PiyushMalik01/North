import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { readNode } from './service';
import { createSkillTree, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { POST as postLesson } from '@/app/api/skills/[id]/lessons/route';

describe('draft lessons', () => {
  it('are absent from the node and do not hold back a prerequisite', async () => {
    const user = await createUser();
    signInAs(user);
    const { first, second } = await createSkillTree();
    await prisma.learningContent.update({
      where: { id: first.content[1].id },
      data: { status: 'DRAFT' },
    });
    const tick = (contentId: string) =>
      postLesson(jsonRequest(`/api/skills/${first.id}/lessons`, { contentId, done: true }), {
        params: Promise.resolve({ id: first.id }),
      });

    const node = await readNode(user.id, first.id);
    expect(node.lessons.map((l) => l.id)).toEqual([first.content[0].id]);
    expect(node.lessonsTotal).toBe(1);
    expect(node.lessons[0].origin).toBe('CURATED');

    expect((await tick(first.content[1].id)).status).toBe(404);
    expect((await tick(first.content[0].id)).status).toBe(200);
    expect(await readNode(user.id, first.id)).toMatchObject({ cleared: true, lessonsDone: 1 });
    expect((await readNode(user.id, second.id)).state).toBe('open');
  });
});
