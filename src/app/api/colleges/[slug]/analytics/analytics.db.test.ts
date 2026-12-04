import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { GET as analytics } from './route';
import { GET as exportCsv } from './export/route';

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function setup() {
  const slug = `an-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const c = await prisma.college.create({ data: { name: `College ${slug}`, slug, status: 'APPROVED' } });
  const member = async (role: 'STUDENT' | 'TEACHER' | 'COLLEGE_ADMIN', attrs?: number) => {
    const u = await createUser();
    await prisma.collegeMember.create({
      data: { userId: u.id, collegeId: c.id, role, status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() },
    });
    if (attrs !== undefined) {
      await prisma.userProfile.upsert({
        where: { userId: u.id },
        update: { depth: attrs, execution: attrs, consistency: attrs, clarity: attrs, collaboration: attrs, attributesAt: new Date(), branch: 'COE' },
        create: { userId: u.id, depth: attrs, execution: attrs, consistency: attrs, clarity: attrs, collaboration: attrs, attributesAt: new Date(), branch: 'COE' },
      });
    }
    return u;
  };
  await prisma.placementSeason.create({
    data: {
      collegeId: c.id,
      session: '2025-26',
      summary: { totalOffersExtended: 3 },
      branches: { create: [{ branch: 'COE', offers: 3, batchStrength: 10 }] },
      companies: {
        create: [
          { name: '=Evil Corp', offers: { create: [{ role: 'SDE', kind: 'FTE', kindLabel: 'FTE', ctcLPA: 12, selected: 2 }] } },
          { name: 'Acme', offers: { create: [{ role: 'Intern', kind: 'INTERN', kindLabel: 'intern', stipendPerMonth: 40000, selected: 1 }] } },
        ],
      },
    },
  });
  return { c, member };
}

describe('college analytics', () => {
  it('gives staff the cohort and everyone the placements', async () => {
    const { c, member } = await setup();
    const admin = await member('COLLEGE_ADMIN');
    await member('STUDENT', 80);
    const student = await member('STUDENT', 40);

    signInAs(admin);
    const a = await (await analytics(getRequest('/x'), params(c.slug))).json();
    expect(a.staff).toBe(true);
    expect(a.cohort.students).toBe(2);
    expect(a.cohort.averageReadiness).toBe(60);
    expect(a.placements.companies).toBe(2);
    expect(a.placements.ctcBands.find((b: { label: string }) => b.label === '10 to 15').offers).toBe(2);

    signInAs(student);
    const s = await (await analytics(getRequest('/x'), params(c.slug))).json();
    expect(s.staff).toBe(false);
    expect(s.cohort).toBeNull();
    expect(s.placements.roles).toBe(2);
  });

  it('refuses outsiders', async () => {
    const { c } = await setup();
    signInAs(await createUser());
    expect((await analytics(getRequest('/x'), params(c.slug))).status).toBe(403);
  });

  it('exports CSV: placements to members, the student list to the college admin only', async () => {
    const { c, member } = await setup();
    const admin = await member('COLLEGE_ADMIN');
    const teacher = await member('TEACHER');
    await member('STUDENT', 70);

    signInAs(teacher);
    expect((await exportCsv(getRequest('/x?kind=cohort'), params(c.slug))).status).toBe(403);
    const p = await exportCsv(getRequest('/x?kind=placements'), params(c.slug));
    expect(p.headers.get('content-type')).toContain('text/csv');
    const text = await p.text();
    expect(text.split('\r\n')[0]).toContain('company,role');
    expect(text).toContain("'=Evil Corp");

    signInAs(admin);
    const cohort = await (await exportCsv(getRequest('/x?kind=cohort'), params(c.slug))).text();
    expect(cohort.split('\r\n').filter(Boolean)).toHaveLength(2);
    expect(await prisma.activityLog.count({ where: { userId: admin.id, action: 'college.analytics.export' } })).toBe(1);
  });
});
