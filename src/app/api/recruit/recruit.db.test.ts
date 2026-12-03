import { describe, expect, it } from 'vitest';
import { GET as recruit } from './route';
import { GET as getSharing, PUT as putSharing } from '../profile/sharing/route';
import { prisma } from '@/lib/prisma';
import { readPublicReport, readReport } from '@/lib/careers/report';
import { NO_PARAMS, createSkillTree, createUser } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const put = (body: unknown) =>
  putSharing(
    new Request('http://localhost/api/profile/sharing', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    NO_PARAMS
  );
const search = (qs = '') => recruit(new Request(`http://localhost/api/recruit${qs}`), NO_PARAMS);

async function passSkill(userId: string, skillId: string, score: number) {
  const a = await prisma.assessment.create({
    data: { type: 'SKILL', title: 'Test', description: 'Test', skillId, difficulty: 'BEGINNER' },
  });
  await prisma.assessmentResult.create({
    data: { userId, assessmentId: a.id, score, maxScore: 100, timeSpent: 60, passed: true },
  });
}

describe('PUT /api/profile/sharing', () => {
  it('needs a session', async () => {
    signOut();
    expect((await put({ username: 'abc' })).status).toBe(401);
  });

  it('starts private and keeps the order of consent', async () => {
    const user = await createUser();
    signInAs(user);
    expect(await (await getSharing(new Request('http://localhost'), NO_PARAMS)).json()).toEqual({
      username: null,
      publicProfile: false,
      recruiterVisible: false,
    });
    expect((await put({ publicProfile: true })).status).toBe(400);
    expect((await put({ username: 'admin' })).status).toBe(400);
    expect((await put({ username: 'bad name' })).status).toBe(400);
    expect((await put({ username: '  Aanya_K ' })).status).toBe(200);
    expect((await put({ recruiterVisible: true })).status).toBe(400);
    expect((await put({ publicProfile: true, recruiterVisible: true })).status).toBe(200);

    // Going private also leaves recruiter search.
    const off = await (await put({ publicProfile: false })).json();
    expect(off).toEqual({ username: 'aanya_k', publicProfile: false, recruiterVisible: false });
  });

  it('refuses a taken handle with 409', async () => {
    const a = await createUser();
    signInAs(a);
    await put({ username: 'taken' });
    signInAs(await createUser());
    expect((await put({ username: 'TAKEN' })).status).toBe(409);
  });
});

describe('student report', () => {
  it('shows proven skills and stays hidden until public', async () => {
    const user = await createUser();
    const { first } = await createSkillTree();
    await passSkill(user.id, first.id, 87);
    signInAs(user);
    await put({ username: 'shown' });

    expect(await readPublicReport('shown')).toBeNull();
    const own = await readReport(user.id);
    expect(own?.skills).toEqual([expect.objectContaining({ slug: first.slug, score: 87 })]);
    expect(JSON.stringify(own)).not.toContain(user.email);

    await put({ publicProfile: true });
    expect((await readPublicReport('shown'))?.username).toBe('shown');
    expect(await readPublicReport('nobody')).toBeNull();

    await prisma.user.update({ where: { id: user.id }, data: { status: 'SUSPENDED' } });
    expect(await readPublicReport('shown')).toBeNull();
  });
});

describe('GET /api/recruit', () => {
  it('is for recruiters and admins only', async () => {
    signOut();
    expect((await search()).status).toBe(401);
    signInAs(await createUser('STUDENT'));
    expect((await search()).status).toBe(403);
    signInAs(await createUser('RECRUITER'));
    expect((await search()).status).toBe(200);
  });

  it('returns only learners who opted in, filtered by proven skill', async () => {
    const { first, second } = await createSkillTree();
    const opted = await createUser();
    const publicOnly = await createUser();
    const hidden = await createUser();
    for (const [u, name] of [
      [opted, 'opted'],
      [publicOnly, 'public_only'],
      [hidden, 'hidden'],
    ] as const) {
      await passSkill(u.id, first.id, 90);
      signInAs(u);
      await put({ username: name });
    }
    signInAs(opted);
    await put({ publicProfile: true, recruiterVisible: true });
    signInAs(publicOnly);
    await put({ publicProfile: true });

    signInAs(await createUser('RECRUITER'));
    const all = await (await search()).json();
    expect(all.results.map((r: { username: string }) => r.username)).toEqual(['opted']);
    expect(JSON.stringify(all)).not.toContain('@');

    expect((await (await search(`?skill=${first.slug}`)).json()).results).toHaveLength(1);
    expect((await (await search(`?skill=${second.slug}`)).json()).results).toHaveLength(0);
    expect((await search('?skill=Bad%20Slug')).status).toBe(400);
    expect((await search('?email=x')).status).toBe(400);
  });
});
