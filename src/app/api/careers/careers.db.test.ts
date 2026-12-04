import { describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { GET as adminGet, POST as addRole } from '../admin/market/roles/route';
import { PUT as putRole, DELETE as deleteRole } from '../admin/market/roles/[id]/route';
import { POST as addFirm } from '../admin/market/firms/route';
import { PUT as putFirm } from '../admin/market/firms/[id]/route';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createSkillTree, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const careers = async () =>
  (await GET(new Request('http://localhost/api/careers'), NO_PARAMS)).json();
const put = (url: string, body: unknown) =>
  new Request(`http://localhost${url}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const role = (
  skills: { nodeId: string; weight: number }[],
  extra: Record<string, unknown> = {}
) => ({
  slug: 'frontend-engineer',
  title: 'Frontend engineer',
  summary: 'Builds interfaces.',
  demand: 80,
  trend: 'UP',
  salaryMinLpa: 4,
  salaryMaxLpa: 12,
  source: 'Test source',
  sourceUrl: '',
  asOf: '2026-12-01',
  published: true,
  sortOrder: 0,
  skills,
  ...extra,
});

describe('GET /api/careers', () => {
  it('needs a session', async () => {
    signOut();
    expect((await GET(new Request('http://localhost/api/careers'), NO_PARAMS)).status).toBe(401);
  });

  it('matches roles against the skills the learner has passed, and hides unpublished rows', async () => {
    const { first, second } = await createSkillTree();
    const r = await prisma.marketRole.create({
      data: {
        slug: 'fe',
        title: 'FE',
        summary: 's',
        demand: 80,
        source: 'x',
        asOf: new Date('2026-12-01'),
        skills: {
          create: [
            { nodeId: first.id, weight: 3 },
            { nodeId: second.id, weight: 1 },
          ],
        },
      },
    });
    await prisma.marketRole.create({
      data: {
        slug: 'hidden',
        title: 'Hidden',
        summary: 's',
        demand: 10,
        source: 'x',
        asOf: new Date('2026-12-01'),
        published: false,
      },
    });
    await prisma.firm.create({
      data: {
        slug: 'acme',
        name: 'Acme',
        blurb: 'b',
        sector: 'SaaS',
        roles: { create: { roleId: r.id } },
      },
    });

    const user = await createUser();
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date() },
    });
    signInAs(user);
    const body = await careers();
    expect(body.roles.map((x: { slug: string }) => x.slug)).toEqual(['fe']);
    expect(body.roles[0].match).toBe(75);
    expect(body.roles[0].firms).toEqual([{ slug: 'acme', name: 'Acme' }]);
    expect(body.skills[0]).toMatchObject({ nodeId: first.id, demand: 100, state: 'done' });
    expect(body.firms[0].roles).toEqual([{ slug: 'fe', title: 'FE', match: 75 }]);
    expect(body.asOf).toBe('2026-12-01');
  });
});

describe('admin market', () => {
  it('refuses a learner', async () => {
    signInAs(await createUser());
    expect(
      (await adminGet(new Request('http://localhost/api/admin/market/roles'), NO_PARAMS)).status
    ).toBe(403);
    expect(
      (await addRole(jsonRequest('/api/admin/market/roles', role([])), NO_PARAMS)).status
    ).toBe(403);
  });

  it('creates, replaces and deletes a role with its skills', async () => {
    const { first, second } = await createSkillTree();
    signInAs(await createUser('ADMIN'));
    const res = await addRole(
      jsonRequest('/api/admin/market/roles', role([{ nodeId: first.id, weight: 3 }])),
      NO_PARAMS
    );
    expect(res.status).toBe(201);
    const { id } = await res.json();

    expect(
      (
        await putRole(
          put(
            `/api/admin/market/roles/${id}`,
            role([{ nodeId: second.id, weight: 2 }], { demand: 40 })
          ),
          ctx(id)
        )
      ).status
    ).toBe(200);
    const skills = await prisma.marketRoleSkill.findMany({ where: { roleId: id } });
    expect(skills).toEqual([{ roleId: id, nodeId: second.id, weight: 2 }]);
    expect((await prisma.marketRole.findUniqueOrThrow({ where: { id } })).demand).toBe(40);

    const all = await (
      await adminGet(new Request('http://localhost/api/admin/market/roles'), NO_PARAMS)
    ).json();
    expect(all.roles[0].skills).toEqual([{ nodeId: second.id, weight: 2 }]);
    expect(all.nodes.length).toBeGreaterThanOrEqual(3);

    expect(
      (await deleteRole(new Request('http://localhost/x', { method: 'DELETE' }), ctx(id))).status
    ).toBe(200);
    expect(await prisma.marketRoleSkill.count()).toBe(0);
  });

  it('refuses bad input: slug clash, inverted pay band, unknown skill, outside link', async () => {
    const { first } = await createSkillTree();
    signInAs(await createUser('ADMIN'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const post = (body: unknown) =>
      addRole(jsonRequest('/api/admin/market/roles', body), NO_PARAMS);
    expect((await post(role([{ nodeId: first.id, weight: 3 }]))).status).toBe(201);
    expect((await post(role([]))).status).toBe(409);
    expect((await post(role([], { slug: 'b', salaryMinLpa: 20, salaryMaxLpa: 5 }))).status).toBe(
      400
    );
    expect((await post(role([{ nodeId: 'nope', weight: 3 }], { slug: 'c' }))).status).toBe(400);
    expect((await post(role([], { slug: 'd', sourceUrl: 'javascript:alert(1)' }))).status).toBe(
      400
    );
    expect((await post(role([{ nodeId: first.id, weight: 4 }], { slug: 'e' }))).status).toBe(400);
    expect((await post(role([], { slug: 'Bad Slug' }))).status).toBe(400);
  });

  it('creates a firm and replaces its roles', async () => {
    signInAs(await createUser('ADMIN'));
    const a = await prisma.marketRole.create({
      data: { slug: 'a', title: 'A', summary: 's', demand: 1, source: 'x', asOf: new Date() },
    });
    const b = await prisma.marketRole.create({
      data: { slug: 'b', title: 'B', summary: 's', demand: 1, source: 'x', asOf: new Date() },
    });
    const firm = {
      slug: 'acme',
      name: 'Acme',
      blurb: 'b',
      sector: 'SaaS',
      url: 'https://acme.test',
      stack: ['Go'],
      published: true,
      sortOrder: 0,
      roleIds: [a.id],
    };
    const res = await addFirm(jsonRequest('/api/admin/market/firms', firm), NO_PARAMS);
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect(
      (
        await putFirm(
          put(`/api/admin/market/firms/${id}`, { ...firm, roleIds: [b.id, b.id] }),
          ctx(id)
        )
      ).status
    ).toBe(200);
    expect(
      await prisma.firmRole.findMany({ where: { firmId: id }, select: { roleId: true } })
    ).toEqual([{ roleId: b.id }]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(
      (
        await putFirm(
          put(`/api/admin/market/firms/${id}`, { ...firm, roleIds: ['ghost'] }),
          ctx(id)
        )
      ).status
    ).toBe(400);
  });
});
