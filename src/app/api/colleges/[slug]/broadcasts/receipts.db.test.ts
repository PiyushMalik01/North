import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { notify } from '@/lib/notifications/service';
import { GET as list } from './route';
import { POST as markRead } from './read/route';

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function college() {
  const c = await prisma.college.create({
    data: { name: `Rcpt ${Date.now()}`, slug: `rcpt-${Date.now()}`, status: 'APPROVED' },
  });
  const member = async (role: 'STUDENT' | 'COLLEGE_ADMIN') => {
    const u = await createUser();
    await prisma.collegeMember.create({
      data: { userId: u.id, collegeId: c.id, role, status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() },
    });
    return u;
  };
  return { c, member };
}

describe('broadcast read receipts', () => {
  it('counts delivered and read, shows them to the college admin only, and marks reads on view', async () => {
    const { c, member } = await college();
    const admin = await member('COLLEGE_ADMIN');
    const a = await member('STUDENT');
    const b = await member('STUDENT');
    const bc = await prisma.broadcast.create({ data: { collegeId: c.id, authorId: admin.id, title: 'Exam', body: 'Friday' } });
    for (const u of [a, b]) await notify(u.id, { kind: 'SYSTEM', title: 'Exam', body: 'Friday', key: `broadcast:${bc.id}` });

    signInAs(admin);
    let items = (await (await list(getRequest('/x'), params(c.slug))).json()).items;
    expect(items[0].receipt).toEqual({ sent: 2, read: 0 });

    signInAs(a);
    items = (await (await list(getRequest('/x'), params(c.slug))).json()).items;
    expect(items[0].receipt).toBeNull();
    expect((await markRead(jsonRequest('/x', { ids: [bc.id] }), params(c.slug))).status).toBe(200);

    signInAs(admin);
    items = (await (await list(getRequest('/x'), params(c.slug))).json()).items;
    expect(items[0].receipt).toEqual({ sent: 2, read: 1 });
  });

  it('ignores ids from another college', async () => {
    const one = await college();
    const two = await college();
    const admin2 = await two.member('COLLEGE_ADMIN');
    const bc = await prisma.broadcast.create({ data: { collegeId: two.c.id, authorId: admin2.id, title: 'T', body: 'B' } });
    const u = await one.member('STUDENT');
    await notify(u.id, { kind: 'SYSTEM', title: 'T', body: 'B', key: `broadcast:${bc.id}` });
    signInAs(u);
    const res = await (await markRead(jsonRequest('/x', { ids: [bc.id] }), params(one.c.slug))).json();
    expect(res.changed).toBe(0);
  });
});
