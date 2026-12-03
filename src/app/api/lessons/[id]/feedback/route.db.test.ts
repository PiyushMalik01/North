import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET, PUT } from './route';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const put = (id: string, body: unknown) =>
  PUT(
    new Request(`http://localhost/api/lessons/${id}/feedback`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    ctx(id)
  );
const get = (id: string) => GET(new Request(`http://localhost/api/lessons/${id}/feedback`), ctx(id));

describe('/api/lessons/[id]/feedback', () => {
  it('refuses a signed-out caller', async () => {
    const { first } = await createSkillTree();
    signOut();
    expect((await put(first.content[0].id, { helpful: true })).status).toBe(401);
    expect((await get(first.content[0].id)).status).toBe(401);
  });

  it('rejects a body that is not exactly helpful and an optional short reason', async () => {
    signInAs(await createUser());
    const { first } = await createSkillTree();
    const id = first.content[0].id;
    expect((await put(id, {})).status).toBe(400);
    expect((await put(id, { helpful: 'yes' })).status).toBe(400);
    expect((await put(id, { helpful: false, reason: 'x'.repeat(201) })).status).toBe(400);
    expect((await put(id, { helpful: true, userId: 'someone-else' })).status).toBe(400);
  });

  it('answers 404 for a draft lesson and for a lesson on a hidden skill', async () => {
    signInAs(await createUser());
    const { first } = await createSkillTree();
    const [draft, retired] = first.content;
    await prisma.learningContent.update({ where: { id: draft.id }, data: { status: 'DRAFT' } });
    await prisma.skillNode.update({ where: { id: first.id }, data: { retiredAt: new Date() } });
    expect((await put(draft.id, { helpful: true })).status).toBe(404);
    expect((await put(retired.id, { helpful: true })).status).toBe(404);

    const unpublished = await createSkillTree({ published: false });
    expect((await put(unpublished.first.content[0].id, { helpful: true })).status).toBe(404);
    expect((await get(unpublished.first.content[0].id)).status).toBe(404);
    expect((await put('no-such-lesson', { helpful: true })).status).toBe(404);
  });

  it('still takes feedback on a locked skill, which learners may read', async () => {
    signInAs(await createUser());
    const { second } = await createSkillTree();
    expect((await put(second.content[0].id, { helpful: true })).status).toBe(200);
  });

  it('saves, then updates in place, and keeps each learner apart', async () => {
    const user = await createUser();
    const other = await createUser();
    const { first } = await createSkillTree();
    const id = first.content[0].id;

    signInAs(user);
    expect(await (await get(id)).json()).toEqual({ feedback: null });
    const saved = await put(id, { helpful: false, reason: '  too fast  ' });
    expect(await saved.json()).toEqual({ feedback: { helpful: false, reason: 'too fast' } });

    const again = await put(id, { helpful: true, reason: 'ignored once helpful' });
    expect(await again.json()).toEqual({ feedback: { helpful: true, reason: null } });
    expect(await prisma.lessonFeedback.count({ where: { userId: user.id, contentId: id } })).toBe(1);
    expect(await (await get(id)).json()).toEqual({ feedback: { helpful: true, reason: null } });

    signInAs(other);
    expect(await (await get(id)).json()).toEqual({ feedback: null });
  });
});
