import { describe, expect, it } from 'vitest';
import type { User } from '@prisma/client';
import { GET, POST } from './route';
import { DELETE } from './[id]/route';
import { createUser } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

type C = Awaited<ReturnType<typeof createCollege>>;
const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const idCtx = (slug: string, id: string) => ({ params: Promise.resolve({ slug, id }) });
const req = (method: string, url = '/x', body?: unknown) =>
  new Request(`http://localhost${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
const valid = { kind: 'ANNOUNCEMENT', title: 'Exam week', body: 'Exams start on Monday.' };

let n = 0;
// Every call gets its own title so the duplicate guard does not fire by accident.
const post = (u: User, c: C, body: Record<string, unknown> = valid) => {
  signInAs(u);
  return POST(req('POST', '/x', { ...body, title: `${body.title as string} ${++n}` }), ctx(c.slug));
};
const postExact = (u: User, c: C, body: unknown) => {
  signInAs(u);
  return POST(req('POST', '/x', body), ctx(c.slug));
};
const list = (u: User, c: C, qs = '') => {
  signInAs(u);
  return GET(req('GET', `/x${qs}`), ctx(c.slug));
};
const remove = (u: User, c: C, id: string) => {
  signInAs(u);
  return DELETE(req('DELETE'), idCtx(c.slug, id));
};
const idOf = async (res: Response) => ((await res.json()) as { id: string }).id;

async function setup() {
  const college = await createCollege('b.edu.in');
  const admin = await addMember(college.id, 'COLLEGE_ADMIN');
  const teacher = await addMember(college.id, 'TEACHER');
  const student = await addMember(college.id);
  return { college, admin, teacher, student };
}

describe('posting', () => {
  it('follows the permission matrix', async () => {
    const { college, admin, teacher, student } = await setup();
    const research = { ...valid, kind: 'RESEARCH_HELP' };
    expect((await POST(req('POST', '/x', valid), ctx(college.slug))).status).toBe(401);
    expect((await post(student, college)).status).toBe(403);
    expect((await post(student, college, research)).status).toBe(403);
    expect((await post(teacher, college)).status).toBe(403);
    expect((await post(teacher, college, research)).status).toBe(201);
    expect((await post(admin, college)).status).toBe(201);
    expect((await post(admin, college, research)).status).toBe(201);
    expect((await post(await createUser('ADMIN'), college)).status).toBe(201);
    const other = await createCollege('o.edu.in');
    expect((await post(await addMember(other.id, 'COLLEGE_ADMIN'), college)).status).toBe(403);
    expect((await post(await addPending(college.id), college)).status).toBe(403);
  });

  it('validates the body', async () => {
    const { college, admin } = await setup();
    expect((await postExact(admin, college, { ...valid, title: 'x' })).status).toBe(400);
    expect((await post(admin, college, { ...valid, kind: 'OTHER' })).status).toBe(400);
    expect((await post(admin, college, { ...valid, remindAt: new Date(Date.now() - 1000) })).status).toBe(400);
    expect((await post(admin, college, { ...valid, remindAt: new Date(Date.now() + 61 * 86_400_000) })).status).toBe(400);
    expect((await post(admin, college, { ...valid, remindAt: new Date(Date.now() + 86_400_000) })).status).toBe(201);
    expect((await POST(req('POST', '/x', valid), ctx('nope'))).status).toBe(404);
  });

  it('refuses the same broadcast twice within a minute, per author', async () => {
    const { college, admin } = await setup();
    const other = await addMember(college.id, 'COLLEGE_ADMIN');
    expect((await postExact(admin, college, valid)).status).toBe(201);
    expect((await postExact(admin, college, valid)).status).toBe(409);
    expect((await postExact(other, college, valid)).status).toBe(201);
    expect(await prisma.broadcast.count({ where: { authorId: admin.id } })).toBe(1);
    await prisma.broadcast.updateMany({ data: { createdAt: new Date(Date.now() - 61_000) } });
    expect((await postExact(admin, college, valid)).status).toBe(201);
  });

  it('rate limits at 10 a day', async () => {
    const { college, admin } = await setup();
    const codes: number[] = [];
    for (let i = 0; i < 11; i++) codes.push((await post(admin, college)).status);
    expect(codes.slice(9)).toEqual([201, 429]);
  });

  it('reaches only active members of that college, not the author, and sets sentAt', async () => {
    const { college, admin, teacher, student } = await setup();
    const pending = await addPending(college.id);
    const other = await createCollege('o.edu.in');
    const outsider = await addMember(other.id);
    const id = await idOf(await post(admin, college));
    const got = await prisma.notification.findMany({ where: { key: `broadcast:${id}` } });
    expect(got.map((n) => n.userId).sort()).toEqual([teacher.id, student.id].sort());
    expect(got.every((n) => n.kind === 'SYSTEM' && n.link === '/huddle/college')).toBe(true);
    expect([pending.id, outsider.id, admin.id].some((u) => got.some((n) => n.userId === u))).toBe(false);
    expect((await prisma.broadcast.findUniqueOrThrow({ where: { id } })).sentAt).not.toBeNull();
  });

  it('uses SOCIAL for research help', async () => {
    const { college, teacher, student } = await setup();
    const id = await idOf(await post(teacher, college, { ...valid, kind: 'RESEARCH_HELP' }));
    expect((await prisma.notification.findFirstOrThrow({ where: { userId: student.id, key: `broadcast:${id}` } })).kind).toBe('SOCIAL');
  });
});

describe('listing', () => {
  it('is for members and platform admins; outsiders get 404', async () => {
    const { college, admin, student } = await setup();
    await post(admin, college);
    const other = await createCollege('o.edu.in');
    expect((await list(await addMember(other.id), college)).status).toBe(404);
    expect((await list(await createUser(), college)).status).toBe(404);
    expect((await list(await addPending(college.id), college)).status).toBe(404);
    expect((await list(student, college)).status).toBe(200);
    expect((await list(await createUser('ADMIN'), college)).status).toBe(200);
    const body = (await (await list(student, college)).json()) as { items: { authorName: string; authorId?: string }[] };
    expect(body.items[0].authorName).toBe(admin.name);
    expect(JSON.stringify(body)).not.toContain('@test.local');
  });

  it('pages newest first with an opaque cursor', async () => {
    const { college, admin, student } = await setup();
    for (let i = 0; i < 22; i++) {
      await prisma.broadcast.create({ data: { collegeId: college.id, authorId: admin.id, title: `T${i}`, body: 'a long enough body', createdAt: new Date(Date.now() - i * 1000) } });
    }
    const one = (await (await list(student, college)).json()) as { items: { title: string }[]; nextCursor: string };
    expect(one.items).toHaveLength(20);
    expect(one.items[0].title).toBe('T0');
    const two = (await (await list(student, college, `?cursor=${one.nextCursor}`)).json()) as { items: { title: string }[]; nextCursor: string | null };
    expect(two.items.map((i) => i.title)).toEqual(['T20', 'T21']);
    expect(two.nextCursor).toBeNull();
    expect((await list(student, college, '?cursor=garbage')).status).toBe(400);
  });

  it('does not show another college its broadcasts', async () => {
    const { college, admin } = await setup();
    await post(admin, college);
    const other = await createCollege('o.edu.in');
    const body = (await (await list(await addMember(other.id), other)).json()) as { items: unknown[] };
    expect(body.items).toHaveLength(0);
  });
});

describe('deleting', () => {
  it('lets the author, a college admin or a platform admin; keeps sent notifications', async () => {
    const { college, admin, teacher, student } = await setup();
    const research = { ...valid, kind: 'RESEARCH_HELP' };
    const mine = await idOf(await post(teacher, college, research));
    expect((await remove(student, college, mine)).status).toBe(403);
    const peer = await addMember(college.id, 'TEACHER');
    expect((await remove(peer, college, mine)).status).toBe(403);
    const other = await createCollege('o.edu.in');
    expect((await remove(await addMember(other.id, 'COLLEGE_ADMIN'), college, mine)).status).toBe(404);
    expect((await remove(teacher, college, mine)).status).toBe(200);
    expect(await prisma.notification.count({ where: { key: `broadcast:${mine}` } })).toBeGreaterThan(0);
    expect((await remove(teacher, college, mine)).status).toBe(404);
    expect((await remove(admin, college, await idOf(await post(teacher, college, research)))).status).toBe(200);
    expect((await remove(await createUser('ADMIN'), college, await idOf(await post(admin, college)))).status).toBe(200);
    expect(await prisma.broadcast.count()).toBe(0);
  });
});
