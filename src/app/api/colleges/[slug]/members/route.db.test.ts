import { describe, expect, it } from 'vitest';
import type { College, User } from '@prisma/client';
import { GET, PATCH } from './route';
import { createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { addMember, addPending, createCollege, memberOf } from '@/test/db/college-members';

const ctx = (c: College) => ({ params: Promise.resolve({ slug: c.slug }) });
const patch = (c: College, body: unknown) =>
  PATCH(new Request(`http://localhost/api/colleges/${c.slug}/members`, { method: 'PATCH', body: JSON.stringify(body) }), ctx(c));
const list = (c: College, q = '') => GET(getRequest(`/api/colleges/${c.slug}/members${q}`), ctx(c));

async function collegeWithAdmin() {
  const college = await createCollege('c.edu');
  const admin = await addMember(college.id, 'COLLEGE_ADMIN');
  signInAs(admin);
  return { college, admin };
}

async function asPlatformAdmin(): Promise<User> {
  const admin = await createUser('ADMIN');
  signInAs(admin);
  return admin;
}

describe('/api/colleges/[slug]/members', () => {
  it('lists members by status with names and no emails', async () => {
    const { college } = await collegeWithAdmin();
    const pending = await addPending(college.id);
    const res = await list(college, '?status=PENDING');
    expect(res.status).toBe(200);
    const { items } = await res.json();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ userId: pending.id, name: pending.name });
    expect(JSON.stringify(items)).not.toContain('@');
    expect((await list(college, '?status=NOPE')).status).toBe(400);
  });

  it('refuses a student, an admin of another college, and anyone signed out', async () => {
    const college = await createCollege('c.edu');
    const other = await createCollege('o.edu');
    const pending = await addPending(college.id);
    expect((await list(college)).status).toBe(401);
    signInAs(await addMember(college.id));
    expect((await patch(college, { action: 'approve', userId: pending.id })).status).toBe(403);
    signInAs(await addMember(other.id, 'COLLEGE_ADMIN'));
    expect((await patch(college, { action: 'approve', userId: pending.id })).status).toBe(403);
    expect((await list(college)).status).toBe(403);
  });

  it('approves a pending member once, recording who did it', async () => {
    const { college, admin } = await collegeWithAdmin();
    const pending = await addPending(college.id);
    expect((await patch(college, { action: 'approve', userId: pending.id })).status).toBe(200);
    expect(await memberOf(pending.id)).toMatchObject({ status: 'ACTIVE', verifiedBy: 'COLLEGE_ADMIN', verifiedById: admin.id });
    expect((await patch(college, { action: 'approve', userId: pending.id })).status).toBe(409);
    expect((await patch(college, { action: 'approve', userId: 'nobody' })).status).toBe(404);
  });

  it('records a platform admin approval as PLATFORM_ADMIN', async () => {
    const college = await createCollege('c.edu');
    const pending = await addPending(college.id);
    await asPlatformAdmin();
    expect((await patch(college, { action: 'approve', userId: pending.id })).status).toBe(200);
    expect((await memberOf(pending.id))?.verifiedBy).toBe('PLATFORM_ADMIN');
  });

  it('lets a college admin set non-admin roles on ACTIVE members only', async () => {
    const { college } = await collegeWithAdmin();
    const student = await addMember(college.id);
    const pending = await addPending(college.id);
    expect((await patch(college, { action: 'setRole', userId: student.id, role: 'CLUB_OWNER' })).status).toBe(200);
    expect((await memberOf(student.id))?.role).toBe('CLUB_OWNER');
    expect((await patch(college, { action: 'setRole', userId: pending.id, role: 'TEACHER' })).status).toBe(409);
    expect((await patch(college, { action: 'setRole', userId: student.id, role: 'BOSS' })).status).toBe(400);
  });

  it('keeps COLLEGE_ADMIN for platform admins: no grant, no demotion, no removal by a college admin', async () => {
    const { college, admin } = await collegeWithAdmin();
    const student = await addMember(college.id);
    const second = await addMember(college.id, 'COLLEGE_ADMIN');
    expect((await patch(college, { action: 'setRole', userId: student.id, role: 'COLLEGE_ADMIN' })).status).toBe(403);
    expect((await patch(college, { action: 'setRole', userId: admin.id, role: 'STUDENT' })).status).toBe(403);
    expect((await patch(college, { action: 'remove', userId: second.id })).status).toBe(403);
    await asPlatformAdmin();
    expect((await patch(college, { action: 'setRole', userId: student.id, role: 'COLLEGE_ADMIN' })).status).toBe(200);
    expect((await patch(college, { action: 'remove', userId: admin.id })).status).toBe(200);
  });

  it('removes a member of this college only', async () => {
    const { college } = await collegeWithAdmin();
    const other = await createCollege('o.edu');
    const mine = await addMember(college.id);
    const theirs = await addMember(other.id);
    expect((await patch(college, { action: 'remove', userId: theirs.id })).status).toBe(404);
    expect((await patch(college, { action: 'remove', userId: mine.id })).status).toBe(200);
    expect(await memberOf(mine.id)).toBeNull();
    expect(await memberOf(theirs.id)).not.toBeNull();
  });
});
