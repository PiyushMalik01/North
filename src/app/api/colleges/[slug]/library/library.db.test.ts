import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { GET as list } from './route';
import { GET as one } from './[subject]/route';

async function setup() {
  const slug = `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const c = await prisma.college.create({ data: { name: `College ${slug}`, slug, status: 'APPROVED' } });
  await prisma.academicSubject.create({
    data: {
      collegeId: c.id,
      slug: 'ucs301',
      code: 'UCS301',
      name: 'Data Structures',
      year: 2,
      semester: 3,
      branches: ['COE'],
      resources: {
        create: [
          { kind: 'NOTES', title: 'Unit 1', url: 'https://drive.google.com/a', sortOrder: 1 },
          { kind: 'PYQ', title: 'MST 2019', exam: 'MST', examYear: 2019, url: 'https://drive.google.com/b', sortOrder: 0 },
        ],
      },
    },
  });
  const member = async () => {
    const u = await createUser();
    await prisma.collegeMember.create({
      data: { userId: u.id, collegeId: c.id, role: 'STUDENT', status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() },
    });
    return u;
  };
  return { c, member };
}

describe('college study library', () => {
  it('lists subjects with counts and serves one subject grouped, past papers first', async () => {
    const { c, member } = await setup();
    signInAs(await member());
    const l = await (await list(getRequest('/x'), { params: Promise.resolve({ slug: c.slug }) })).json();
    expect(l.subjects).toHaveLength(1);
    expect(l.subjects[0].counts).toEqual({ NOTES: 1, PYQ: 1 });

    const s = await (
      await one(getRequest('/x'), { params: Promise.resolve({ slug: c.slug, subject: 'ucs301' }) })
    ).json();
    expect(s.groups.map((g: { kind: string }) => g.kind)).toEqual(['PYQ', 'NOTES']);
    expect(s.groups[0].items[0]).toMatchObject({ exam: 'MST', examYear: 2019 });
  });

  it('is for verified members only, and 404s an unknown subject', async () => {
    const { c, member } = await setup();
    signInAs(await createUser());
    expect((await list(getRequest('/x'), { params: Promise.resolve({ slug: c.slug }) })).status).toBe(403);
    signInAs(await member());
    const r = await one(getRequest('/x'), { params: Promise.resolve({ slug: c.slug, subject: 'nope' }) });
    expect(r.status).toBe(404);
  });

  it('refuses a link that is not https', async () => {
    const { c } = await setup();
    const s = await prisma.academicSubject.findFirstOrThrow({ where: { collegeId: c.id } });
    await expect(
      prisma.academicResource.create({ data: { subjectId: s.id, kind: 'BOOK', title: 'x', url: 'javascript:alert(1)' } })
    ).rejects.toThrow();
  });
});
