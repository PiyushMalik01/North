import { describe, expect, it } from 'vitest';
import type { User } from '@prisma/client';
import { GET, POST } from './route';
import { PATCH } from './[id]/route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';
import { addMember, createCollege, memberOf } from '@/test/db/college-members';

const apply = (body: unknown) => POST(jsonRequest('/api/teachers/applications', body), NO_PARAMS);
const list = (q = '') => GET(getRequest(`/api/teachers/applications${q}`), NO_PARAMS);
const decide = (id: string, decision: string) =>
  PATCH(new Request(`http://localhost/api/teachers/applications/${id}`, { method: 'PATCH', body: JSON.stringify({ decision }) }), {
    params: Promise.resolve({ id }),
  });

async function applied(user: User, collegeId?: string): Promise<string> {
  signInAs(user);
  const res = await apply({ collegeId, note: 'I teach algorithms' });
  expect(res.status).toBe(201);
  return (await res.json()).application.id;
}

describe('/api/teachers/applications', () => {
  it('college path: member applies, that college admin approves, the member becomes TEACHER', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    const student = await addMember(college.id);
    const id = await applied(student, college.id);
    signInAs(admin);
    const { items } = await (await list()).json();
    expect(items).toHaveLength(1);
    expect(items[0].user.email).toBeUndefined();
    expect((await decide(id, 'APPROVED')).status).toBe(200);
    expect((await memberOf(student.id))?.role).toBe('TEACHER');
    expect((await decide(id, 'REJECTED')).status).toBe(409);
  });

  it('refuses non-members, a second pending application and over 3 a day', async () => {
    const college = await createCollege('c.edu');
    signInAs(await createUser());
    expect((await apply({ collegeId: college.id, note: 'x' })).status).toBe(403);
    expect((await apply({ note: '' })).status).toBe(400);
    expect((await apply({ note: 'x' })).status).toBe(201);
    expect((await apply({ note: 'x' })).status).toBe(409);
    expect((await apply({ note: 'x' })).status).toBe(429);
  });

  it('keeps one pending application when two arrive at once', async () => {
    signInAs(await createUser());
    const results = await Promise.all([apply({ note: 'a' }), apply({ note: 'b' })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('a college admin cannot see or decide another college or a no-college application', async () => {
    const a = await createCollege('a.edu');
    const b = await createCollege('b.edu');
    const adminA = await addMember(a.id, 'COLLEGE_ADMIN');
    const idB = await applied(await addMember(b.id), b.id);
    const idNone = await applied(await createUser());
    signInAs(adminA);
    expect((await decide(idB, 'APPROVED')).status).toBe(403);
    expect((await decide(idNone, 'APPROVED')).status).toBe(403);
    expect((await list(`?collegeId=${b.id}`)).status).toBe(403);
    expect((await list()).status).toBe(200);
    signInAs(await createUser());
    expect((await list()).status).toBe(403);
  });

  it('no-college path: a platform admin approves and the site role becomes TEACHER', async () => {
    const user = await createUser();
    const id = await applied(user);
    signInAs(await createUser('ADMIN'));
    const { items } = await (await list()).json();
    expect(items[0].user.email).toBe(user.email);
    expect((await decide(id, 'APPROVED')).status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe('TEACHER');
    expect((await decide('missing', 'APPROVED')).status).toBe(404);
    expect((await decide(id, 'MAYBE')).status).toBe(400);
  });

  it('will not promote someone who left the college, and rolls the decision back', async () => {
    const college = await createCollege('c.edu');
    const student = await addMember(college.id);
    const id = await applied(student, college.id);
    await prisma.collegeMember.delete({ where: { userId: student.id } });
    signInAs(await addMember(college.id, 'COLLEGE_ADMIN'));
    expect((await decide(id, 'APPROVED')).status).toBe(409);
    expect((await prisma.teacherApplication.findUniqueOrThrow({ where: { id } })).status).toBe('PENDING');
  });

  it('decides once when two approvals race', async () => {
    const id = await applied(await createUser());
    signInAs(await createUser('ADMIN'));
    const results = await Promise.all([decide(id, 'APPROVED'), decide(id, 'REJECTED')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('nobody decides their own application, college admin or platform admin', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    await prisma.collegeMember.update({ where: { userId: admin.id }, data: { role: 'CLUB_OWNER' } });
    const own = await applied(admin, college.id);
    await prisma.collegeMember.update({ where: { userId: admin.id }, data: { role: 'COLLEGE_ADMIN' } });
    expect((await decide(own, 'APPROVED')).status).toBe(403);
    const platform = await createUser('ADMIN');
    await prisma.teacherApplication.update({ where: { id: own }, data: { status: 'REJECTED' } });
    const mine = await prisma.teacherApplication.create({ data: { userId: platform.id, note: 'x' } });
    signInAs(platform);
    expect((await decide(mine.id, 'APPROVED')).status).toBe(403);
  });
});
