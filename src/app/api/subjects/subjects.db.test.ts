import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET, PUT } from './route';
import { NO_PARAMS, createSkillTree, createUser, getRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import type { SubjectSummary } from '@/lib/subjects/service';

const list = async () => {
  const res = await GET(getRequest('/api/subjects'), NO_PARAMS);
  return { res, subjects: ((await res.json()) as { subjects: SubjectSummary[] }).subjects };
};
const put = (slugs: string[]) =>
  PUT(
    new Request('http://localhost/api/subjects', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slugs }),
    }),
    NO_PARAMS
  );

let n = 0;
async function subject(extra: { college?: string; published?: boolean } = {}) {
  n += 1;
  const { tree, first } = await createSkillTree({ published: extra.published });
  await prisma.skillTree.update({
    where: { id: tree.id },
    data: {
      kind: 'SUBJECT',
      sortOrder: n,
      ...(extra.college ? { ownerType: 'COLLEGE', collegeId: extra.college } : {}),
    },
  });
  return { slug: tree.slug, treeId: tree.id, firstId: first.id };
}
const followedSlugs = async (userId: string) =>
  (await prisma.userSubject.findMany({ where: { userId }, select: { tree: { select: { slug: true } } } }))
    .map((r) => r.tree.slug)
    .sort();

async function member(status: 'ACTIVE' | 'PENDING') {
  const user = await createUser();
  const college = await prisma.college.create({ data: { slug: `c-${Date.now()}-${n++}`, name: 'C', status: 'APPROVED' } });
  await prisma.collegeMember.create({ data: { collegeId: college.id, userId: user.id, status, ...(status === 'ACTIVE' ? { verifiedBy: 'COLLEGE_ADMIN', verifiedAt: new Date() } : {}) } });
  return { user, college };
}

describe('/api/subjects', () => {
  it('refuses a signed-out caller', async () => {
    signOut();
    expect((await list()).res.status).toBe(401);
    expect((await put([])).status).toBe(401);
  });

  it('lists platform subjects, hides skill trees, and counts passed topics', async () => {
    signInAs(await createUser());
    const a = await subject();
    await createSkillTree();
    const { subjects } = await list();
    expect(subjects.map((s) => s.slug)).toEqual([a.slug]);
    expect(subjects[0]).toMatchObject({ owner: 'platform', topics: 3, passed: 0, followed: false });

    const user = await createUser();
    signInAs(user);
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: a.firstId, startedAt: new Date(), completedAt: new Date() },
    });
    expect((await list()).subjects[0].passed).toBe(1);
  });

  it('replaces the set and lists followed subjects first', async () => {
    const user = await createUser();
    signInAs(user);
    const [a, b, c] = [await subject(), await subject(), await subject()];
    expect((await put([a.slug, b.slug])).status).toBe(200);
    expect((await put([c.slug])).status).toBe(200);
    expect(await followedSlugs(user.id)).toEqual([c.slug]);
    const { subjects } = await list();
    expect(subjects.map((s) => s.slug)).toEqual([c.slug, a.slug, b.slug]);
    expect(subjects.map((s) => s.followed)).toEqual([true, false, false]);
  });

  it('refuses more than 12, a duplicate, and a skill tree', async () => {
    const user = await createUser();
    signInAs(user);
    const a = await subject();
    const { tree: skill } = await createSkillTree();
    const many = await Promise.all(Array.from({ length: 13 }, () => subject()));
    expect((await put(many.map((s) => s.slug))).status).toBe(400);
    expect((await put([a.slug, a.slug])).status).toBe(400);
    expect((await put([skill.slug])).status).toBe(404);
    expect(await followedSlugs(user.id)).toEqual([]);
  });

  it('shows a college subject to an active member only', async () => {
    const active = await member('ACTIVE');
    const pending = await member('PENDING');
    const s = await subject({ college: active.college.id });

    signInAs(active.user);
    expect((await list()).subjects.map((x) => x.slug)).toEqual([s.slug]);
    expect((await list()).subjects[0].owner).toBe('college');

    signInAs(pending.user);
    expect((await list()).subjects).toEqual([]);
    signInAs(await createUser());
    expect((await list()).subjects).toEqual([]);
  });

  it('refuses a college subject for a non-member and changes nothing', async () => {
    const { college } = await member('ACTIVE');
    const s = await subject({ college: college.id });
    const outsider = await createUser();
    const keep = await subject();
    signInAs(outsider);
    await put([keep.slug]);
    expect((await put([s.slug])).status).toBe(404);
    expect(await followedSlugs(outsider.id)).toEqual([keep.slug]);
  });

  it('ends with exactly one of two concurrent sets', async () => {
    const user = await createUser();
    signInAs(user);
    const [a, b, c] = [await subject(), await subject(), await subject()];
    const done = await Promise.all([put([a.slug, b.slug]), put([c.slug])]);
    expect(done.map((r) => r.status)).toEqual([200, 200]);
    const got = await followedSlugs(user.id);
    expect([[a.slug, b.slug].sort(), [c.slug]]).toContainEqual(got);
  });
});
