import { describe, expect, it } from 'vitest';
import { GET as listGet, POST as askPost } from '@/app/api/doubts/route';
import { DELETE as doubtDelete, GET as doubtGet } from '@/app/api/doubts/[id]/route';
import { POST as answerPost } from '@/app/api/doubts/[id]/answers/route';
import { DELETE as ansDelete, PATCH as ansPatch } from '@/app/api/doubts/answers/[id]/route';
import { POST as helpfulPost } from '@/app/api/doubts/answers/[id]/helpful/route';
import { GET as mentorsGet } from '@/app/api/colleges/[slug]/mentors/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

type U = Awaited<ReturnType<typeof createUser>>;
const p = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (method: string, url: string, body?: unknown) =>
  new Request(`http://localhost${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });

const ask = async (u: U, title = 'How do closures work', nodeId?: string) => {
  signInAs(u);
  return askPost(jsonRequest('/api/doubts', { title, body: 'I do not get closures at all.', nodeId }), NO_PARAMS);
};
const askId = async (u: U, title?: string) => ((await (await ask(u, title)).json()) as { id: string }).id;
const reply = async (u: U, doubtId: string, body = 'Think of a backpack.') => {
  signInAs(u);
  const res = await answerPost(jsonRequest(`/api/doubts/${doubtId}/answers`, { body }), p(doubtId));
  return { res, id: res.status === 201 ? ((await res.json()) as { id: string }).id : '' };
};
const helpful = (u: U, answerId: string) => {
  signInAs(u);
  return helpfulPost(send('POST', `/api/doubts/answers/${answerId}/helpful`), p(answerId));
};
const points = async (userId: string) => (await prisma.userProfile.findUnique({ where: { userId } }))?.mentorPoints ?? 0;

async function setup() {
  const college = await createCollege('a.edu.in');
  const asker = await addMember(college.id);
  const teacher = await addMember(college.id, 'TEACHER');
  return { college, asker, teacher };
}

describe('asking', () => {
  it('needs a session, an active membership, and valid input', async () => {
    const { asker } = await setup();
    expect((await askPost(jsonRequest('/api/doubts', {}), NO_PARAMS)).status).toBe(401);
    expect((await ask(await createUser())).status).toBe(403);
    const c2 = await createCollege('b.edu.in');
    expect((await ask(await addPending(c2.id))).status).toBe(403);
    expect((await ask(asker, 'x')).status).toBe(400);
    expect((await ask(asker, 'ok title', 'nope')).status).toBe(400);
    expect((await ask(asker)).status).toBe(201);
  });

  it('attaches only a node from a tree the asker may read, and answers the rest like a missing node', async () => {
    const { asker } = await setup();
    const open = await createSkillTree();
    const hidden = await createSkillTree({ published: false });
    const other = await createSkillTree();
    const c2 = await createCollege('c.edu.in');
    await prisma.skillTree.update({ where: { id: other.tree.id }, data: { ownerType: 'COLLEGE', collegeId: c2.id } });
    expect((await ask(asker, 'ok title', open.first.id)).status).toBe(201);
    const refused = [await ask(asker, 'ok title', hidden.first.id), await ask(asker, 'ok title', other.first.id), await ask(asker, 'ok title', 'nope')];
    expect(refused.map((r) => r.status)).toEqual([400, 400, 400]);
    expect(new Set(await Promise.all(refused.map((r) => r.text()))).size).toBe(1);
  });

  it('rate limits at 10 a day', async () => {
    const { asker } = await setup();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await ask(asker)).status);
    expect(codes.slice(9)).toEqual([201, 429]);
  });
});

describe('answering', () => {
  it('only teachers and admins of that college', async () => {
    const { college, asker, teacher } = await setup();
    const id = await askId(asker);
    expect((await reply(await addMember(college.id), id)).res.status).toBe(403);
    expect((await reply(asker, id)).res.status).toBe(403);
    const other = await createCollege('b.edu.in');
    expect((await reply(await addMember(other.id, 'TEACHER'), id)).res.status).toBe(404);
    expect((await reply(await createUser(), id)).res.status).toBe(404);
    expect((await reply(await addMember(college.id, 'COLLEGE_ADMIN'), id)).res.status).toBe(201);
    expect((await reply(teacher, id, 'x')).res.status).toBe(400);
    expect((await reply(teacher, id)).res.status).toBe(201);
  });

  it('a teacher who is also the asker cannot answer their own doubt', async () => {
    const { teacher } = await setup();
    expect((await reply(teacher, await askId(teacher))).res.status).toBe(403);
  });

  it('refuses answers once resolved', async () => {
    const { asker, teacher } = await setup();
    const id = await askId(asker);
    const a = await reply(teacher, id);
    await helpful(asker, a.id);
    expect((await reply(teacher, id)).res.status).toBe(409);
  });
});

describe('reading', () => {
  it('members and platform admins read; outsiders get 404', async () => {
    const { college, asker, teacher } = await setup();
    const id = await askId(asker);
    await reply(teacher, id);
    const get = (u: U) => (signInAs(u), doubtGet(getRequest(`/api/doubts/${id}`), p(id)));
    expect((await get(await addMember(college.id))).status).toBe(200);
    expect((await get(await createUser('ADMIN'))).status).toBe(200);
    expect((await get(await createUser())).status).toBe(404);
    expect((await get(await addMember((await createCollege('b.edu.in')).id))).status).toBe(404);
    expect((await get(await addPending(college.id))).status).toBe(404);
    const body = await (await get(asker)).json();
    expect(JSON.stringify(body)).not.toContain('@');
    expect(body.answers[0]).toMatchObject({ authorRole: 'Teacher' });
  });

  it('a member who left keeps their words but loses access', async () => {
    const { asker, teacher } = await setup();
    const id = await askId(asker);
    await reply(teacher, id);
    await prisma.collegeMember.delete({ where: { userId: teacher.id } });
    signInAs(asker);
    const body = await (await doubtGet(getRequest(`/api/doubts/${id}`), p(id))).json();
    expect(body.answers).toHaveLength(1);
    expect(body.answers[0].authorRole).toBeNull();
    signInAs(teacher);
    expect((await doubtGet(getRequest(`/api/doubts/${id}`), p(id))).status).toBe(404);
  });

  it('lists the right college with filters, helpful first in a thread', async () => {
    const { college, asker, teacher } = await setup();
    const other = await addMember((await createCollege('b.edu.in')).id);
    await askId(other);
    const open = await askId(asker, 'open one');
    const done = await askId(asker, 'done one');
    const a1 = await reply(teacher, done, 'first answer');
    const a2 = await reply(teacher, done, 'second answer');
    await helpful(asker, a2.id);
    const list = async (u: U, qs = '') => (signInAs(u), (await listGet(getRequest(`/api/doubts${qs}`), NO_PARAMS)).json());
    const all = await list(teacher);
    expect(all.items.map((i: { id: string }) => i.id)).toEqual([done, open]);
    expect(all.items[0]).toMatchObject({ answerCount: 2, asker: { id: asker.id } });
    expect((await list(teacher, '?filter=open')).items.map((i: { id: string }) => i.id)).toEqual([open]);
    expect((await list(teacher, '?filter=resolved')).items.map((i: { id: string }) => i.id)).toEqual([done]);
    expect((await list(teacher, '?filter=mine')).items).toHaveLength(0);
    expect((await list(asker, '?filter=mine')).items).toHaveLength(2);
    signInAs(asker);
    const thread = await (await doubtGet(getRequest(`/api/doubts/${done}`), p(done))).json();
    expect(thread.answers.map((a: { id: string }) => a.id)).toEqual([a2.id, a1.id]);
    expect(college.id).toBeTruthy();
  });

  it('pages by 30 with a keyset cursor and rejects a malformed one', async () => {
    const { college, asker } = await setup();
    const t = Date.now();
    await prisma.doubt.createMany({
      data: Array.from({ length: 35 }, (_, i) => ({
        collegeId: college.id, askerId: asker.id, title: `Doubt ${i}`, body: 'long enough body',
        createdAt: new Date(t - Math.floor(i / 2) * 1000),
      })),
    });
    signInAs(asker);
    const page1 = await (await listGet(getRequest('/api/doubts'), NO_PARAMS)).json();
    expect(page1.items).toHaveLength(30);
    const page2 = await (await listGet(getRequest(`/api/doubts?cursor=${page1.nextCursor}`), NO_PARAMS)).json();
    expect(page2.items).toHaveLength(5);
    expect(page2.nextCursor).toBeNull();
    const ids = [...page1.items, ...page2.items].map((i: { id: string }) => i.id);
    expect(new Set(ids).size).toBe(35);
    expect((await listGet(getRequest('/api/doubts?cursor=garbage!'), NO_PARAMS)).status).toBe(400);
    expect((await listGet(getRequest('/api/doubts?filter=nope'), NO_PARAMS)).status).toBe(400);
  });
});

describe('helpful', () => {
  it('pays exactly 5 once, even with concurrent calls', async () => {
    const { asker, teacher } = await setup();
    const id = await askId(asker);
    const a = await reply(teacher, id);
    const b = await reply(await addMember((await prisma.collegeMember.findUniqueOrThrow({ where: { userId: asker.id } })).collegeId, 'TEACHER'), id);
    const codes = (await Promise.all([helpful(asker, a.id), helpful(asker, a.id), helpful(asker, b.id)])).map((r) => r.status).sort();
    expect(codes).toEqual([200, 409, 409]);
    expect(await prisma.doubtAnswer.count({ where: { doubtId: id, helpfulAt: { not: null } } })).toBe(1);
    const paid = (await points(teacher.id)) + (await points((await prisma.doubtAnswer.findUniqueOrThrow({ where: { id: b.id } })).authorId));
    expect(paid).toBe(5);
    expect((await prisma.doubt.findUniqueOrThrow({ where: { id } })).resolvedAt).not.toBeNull();
  });

  it('only the asker; unmarking and re-marking are refused', async () => {
    const { college, asker, teacher } = await setup();
    const id = await askId(asker);
    const a = await reply(teacher, id);
    expect((await helpful(teacher, a.id)).status).toBe(403);
    expect((await helpful(await addMember(college.id), a.id)).status).toBe(403);
    expect((await helpful(await addMember((await createCollege('b.edu.in')).id), a.id)).status).toBe(404);
    expect((await helpful(asker, 'missing')).status).toBe(404);
    expect((await helpful(asker, a.id)).status).toBe(200);
    expect((await helpful(asker, a.id)).status).toBe(409);
    expect(await points(teacher.id)).toBe(5);
  });

  it('a helpful answer cannot be edited or deleted by its author', async () => {
    const { asker, teacher } = await setup();
    const id = await askId(asker);
    const a = await reply(teacher, id);
    const spare = await reply(teacher, id, 'another answer');
    signInAs(teacher);
    expect((await ansPatch(send('PATCH', `/api/doubts/answers/${a.id}`, { body: 'edited text' }), p(a.id))).status).toBe(200);
    await helpful(asker, a.id);
    signInAs(teacher);
    expect((await ansPatch(send('PATCH', `/api/doubts/answers/${a.id}`, { body: 'again' }), p(a.id))).status).toBe(409);
    expect((await ansDelete(send('DELETE', `/api/doubts/answers/${a.id}`), p(a.id))).status).toBe(409);
    expect((await ansDelete(send('DELETE', `/api/doubts/answers/${spare.id}`), p(spare.id))).status).toBe(200);
    signInAs(asker);
    expect((await ansDelete(send('DELETE', `/api/doubts/answers/${a.id}`), p(a.id))).status).toBe(403);
    expect(await points(teacher.id)).toBe(5);
  });
});

describe('answer changes by role', () => {
  it('a demoted teacher keeps the answer but cannot change it', async () => {
    const { asker, teacher } = await setup();
    const a = await reply(teacher, await askId(asker));
    await prisma.collegeMember.update({ where: { userId: teacher.id }, data: { role: 'STUDENT' } });
    signInAs(teacher);
    expect((await ansPatch(send('PATCH', `/api/doubts/answers/${a.id}`, { body: 'edited text' }), p(a.id))).status).toBe(403);
    expect((await ansDelete(send('DELETE', `/api/doubts/answers/${a.id}`), p(a.id))).status).toBe(403);
    expect(await prisma.doubtAnswer.count()).toBe(1);
  });

  it('admin deleting the helpful answer reopens the doubt and keeps the points', async () => {
    const { asker, teacher } = await setup();
    const id = await askId(asker);
    const a = await reply(teacher, id);
    await helpful(asker, a.id);
    signInAs(await createUser('ADMIN'));
    expect((await ansDelete(send('DELETE', `/api/doubts/answers/${a.id}`), p(a.id))).status).toBe(200);
    expect((await prisma.doubt.findUniqueOrThrow({ where: { id } })).resolvedAt).toBeNull();
    expect(await points(teacher.id)).toBe(5);
  });

  it('a malformed path id is a 404', async () => {
    signInAs(await createUser());
    expect((await doubtGet(getRequest('/api/doubts/x'), p('bad id!'))).status).toBe(404);
  });
});

describe('deleting a doubt', () => {
  const del = (u: U, id: string) => (signInAs(u), doubtDelete(send('DELETE', `/api/doubts/${id}`), p(id)));

  it('asker only while unanswered; platform admin any time without touching points', async () => {
    const { college, asker, teacher } = await setup();
    const id = await askId(asker);
    expect((await del(await addMember(college.id), id)).status).toBe(403);
    expect((await del(await createUser(), id)).status).toBe(404);
    const a = await reply(teacher, id);
    expect((await del(asker, id)).status).toBe(409);
    await helpful(asker, a.id);
    expect((await del(await createUser('ADMIN'), id)).status).toBe(200);
    expect(await prisma.doubt.count()).toBe(0);
    expect(await points(teacher.id)).toBe(5);
    const id2 = await askId(asker, 'second doubt');
    expect((await del(asker, id2)).status).toBe(200);
  });
});

describe('mentor board', () => {
  it('orders teachers by points and is for members only', async () => {
    const { college, asker, teacher } = await setup();
    const t2 = await addMember(college.id, 'TEACHER');
    for (const t of [t2, t2, teacher]) {
      const id = await askId(asker, 'doubt ' + Math.random());
      await helpful(asker, (await reply(t, id)).id);
    }
    const get = (u: U) => (signInAs(u), mentorsGet(getRequest('/x'), { params: Promise.resolve({ slug: college.slug }) }));
    const body = await (await get(asker)).json();
    expect(body.items.map((i: { id: string; mentorPoints: number; helpfulCount: number }) => [i.id, i.mentorPoints, i.helpfulCount])).toEqual([
      [t2.id, 10, 2],
      [teacher.id, 5, 1],
    ]);
    expect(JSON.stringify(body)).not.toContain('@');
    expect((await get(await createUser())).status).toBe(404);
    expect((await get(await addPending(college.id))).status).toBe(404);
    expect((await get(await addMember((await createCollege('b.edu.in')).id))).status).toBe(404);
    expect((await get(await createUser('ADMIN'))).status).toBe(200);
  });
});
