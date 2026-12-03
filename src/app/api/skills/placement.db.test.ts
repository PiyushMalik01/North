import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET as getKnown, PUT as putKnown } from './known/route';
import { POST as postPlacement } from './[id]/placement/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { readTrees } from '@/lib/skills/service';
import { signInAs, signOut } from '@/test/db/session';
import type { KnownClaim, PlacementResult, PlacementStart } from '@/lib/skills/types';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const put = (body: unknown) =>
  putKnown(
    new Request('http://localhost/api/skills/known', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    NO_PARAMS
  );
const place = (id: string, body: unknown) =>
  postPlacement(jsonRequest(`/api/skills/${id}/placement`, body), ctx(id));

async function seedQuestions(skillId: string, count = 5) {
  await prisma.question.createMany({
    data: Array.from({ length: count }, (_, i) => ({
      key: `${skillId}-q${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `Question ${i}`,
      options: ['a', 'b', 'c'],
      answerIndex: 1,
    })),
  });
}

/** A learner who claims `first` and has a bank of questions for it. */
async function setup() {
  const user = await createUser();
  signInAs(user);
  const tree = await createSkillTree();
  await seedQuestions(tree.first.id);
  expect((await put({ skills: [{ nodeId: tree.first.id, level: 'advanced' }] })).status).toBe(200);
  return { user, ...tree };
}

describe('PUT /api/skills/known', () => {
  beforeEach(() => signOut());

  it('refuses a caller without a session', async () => {
    expect((await put({ skills: [] })).status).toBe(401);
    expect((await getKnown(getRequest('/api/skills/known'), NO_PARAMS)).status).toBe(401);
  });

  it('replaces the whole set and leaves progress alone', async () => {
    const { user, first, second } = await setup();
    await prisma.userSkillProgress.update({
      where: { userId_skillId: { userId: user.id, skillId: first.id } },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    const res = await put({ skills: [{ nodeId: second.id, level: 'beginner' }] });
    const { claims } = (await res.json()) as { claims: KnownClaim[] };
    expect(claims.map((c) => [c.nodeId, c.level])).toEqual([[second.id, 'beginner']]);

    const old = await prisma.userSkillProgress.findUniqueOrThrow({
      where: { userId_skillId: { userId: user.id, skillId: first.id } },
    });
    expect(old).toMatchObject({ claimedLevel: null, status: 'COMPLETED' });
    expect(old.completedAt).not.toBeNull();
    const got = (await (await getKnown(getRequest('/api/skills/known'), NO_PARAMS)).json()) as {
      claims: KnownClaim[];
    };
    expect(got.claims).toHaveLength(1);
  });

  it('refuses an unknown node, a duplicate and a retired node', async () => {
    const { second, third } = await setup();
    expect((await put({ skills: [{ nodeId: 'nope', level: 'beginner' }] })).status).toBe(400);
    const dup = { nodeId: second.id, level: 'beginner' };
    expect((await put({ skills: [dup, dup] })).status).toBe(400);
    await prisma.skillNode.update({ where: { id: third.id }, data: { retiredAt: new Date() } });
    expect((await put({ skills: [{ nodeId: third.id, level: 'beginner' }] })).status).toBe(400);
  });
});

describe('POST /api/skills/[id]/placement', () => {
  it('hides the answers, and a pass places the node and unlocks a dependent', async () => {
    const { user, tree, first, second, third } = await setup();
    const res = await place(first.id, { action: 'start' });
    const started = (await res.json()) as PlacementStart;
    expect(started.questions).toHaveLength(5);
    expect(JSON.stringify(started)).not.toContain('answerIndex');
    for (const q of started.questions) expect(Object.keys(q).sort()).toEqual(['id', 'options', 'prompt']);

    const out = await place(first.id, { action: 'submit', token: started.token, answers: [1, 1, 1, 1, 1] });
    expect(await out.json()).toMatchObject({ score: 100, passed: true });

    const row = await prisma.userSkillProgress.findUniqueOrThrow({
      where: { userId_skillId: { userId: user.id, skillId: first.id } },
    });
    expect(row.placedAt).not.toBeNull();
    expect(row.completedAt).toBeNull();

    const [read] = (await readTrees(user.id)).filter((t) => t.id === tree.id);
    const state = (id: string) => read.nodes.find((n) => n.id === id)!.state;
    expect([state(first.id), state(second.id), state(third.id)]).toEqual(['open', 'open', 'locked']);
    expect(await prisma.userProfile.findUnique({ where: { userId: user.id } })).toBeNull();
  });

  it('a failed check records the score and places nothing', async () => {
    const { user, first, second } = await setup();
    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    const out = await place(first.id, { action: 'submit', token: started.token, answers: [0, 0, 0, 0, null] });
    expect(await out.json()).toEqual({ ok: true, score: null, passed: false });

    const row = await prisma.userSkillProgress.findUniqueOrThrow({
      where: { userId_skillId: { userId: user.id, skillId: first.id } },
    });
    expect([row.placementScore, row.placedAt]).toEqual([0, null]);
    const [read] = await readTrees(user.id);
    expect(read.nodes.find((n) => n.id === second.id)!.state).toBe('locked');
    // The stored score is not read back out either.
    const claims = (await (await getKnown(getRequest('/api/skills/known'), NO_PARAMS)).json()) as {
      claims: KnownClaim[];
    };
    expect(claims.claims[0].placementScore).toBeNull();
  });

  it('refuses a second hand-in of the same token', async () => {
    const { first } = await setup();
    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    const hand = (answers: number[]) => place(first.id, { action: 'submit', token: started.token, answers });
    expect((await hand([0, 0, 0, 0, 0])).status).toBe(200);
    expect((await hand([1, 1, 1, 1, 1])).status).toBe(429);
  });

  it('keeps a placed skill claimed when the claims are replaced', async () => {
    const { user, first, second } = await setup();
    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    await place(first.id, { action: 'submit', token: started.token, answers: [1, 1, 1, 1, 1] });

    await put({ skills: [{ nodeId: second.id, level: 'beginner' }] });
    const row = await prisma.userSkillProgress.findUniqueOrThrow({
      where: { userId_skillId: { userId: user.id, skillId: first.id } },
    });
    expect(row.claimedLevel).not.toBeNull();
    expect(row.placedAt).not.toBeNull();
    const { claims } = (await (await getKnown(getRequest('/api/skills/known'), NO_PARAMS)).json()) as {
      claims: KnownClaim[];
    };
    expect(claims.find((c) => c.nodeId === first.id)).toMatchObject({ placed: true, placementScore: 100 });
  });

  it('refuses a hand-in once the claim has been removed', async () => {
    const { first, second } = await setup();
    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    await put({ skills: [{ nodeId: second.id, level: 'beginner' }] });
    const out = await place(first.id, { action: 'submit', token: started.token, answers: [1, 1, 1, 1, 1] });
    expect(out.status).toBe(409);
  });

  it('refuses a node the learner did not claim, a thin bank and a stolen token', async () => {
    const { first, second } = await setup();
    expect((await place(second.id, { action: 'start' })).status).toBe(409);

    await put({ skills: [{ nodeId: first.id, level: 'beginner' }, { nodeId: second.id, level: 'beginner' }] });
    expect((await place(second.id, { action: 'start' })).status).toBe(409);

    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    const other = await createUser();
    signInAs(other);
    await put({ skills: [{ nodeId: first.id, level: 'beginner' }] });
    const stolen = await place(first.id, { action: 'submit', token: started.token, answers: [1, 1, 1, 1, 1] });
    expect(stolen.status).toBe(400);
  });

  it('allows three starts a day', async () => {
    const { first } = await setup();
    for (let i = 0; i < 3; i++) expect((await place(first.id, { action: 'start' })).status).toBe(200);
    expect((await place(first.id, { action: 'start' })).status).toBe(429);
  });

  it('never returns a result shape with answers', async () => {
    const { first } = await setup();
    const started = (await (await place(first.id, { action: 'start' })).json()) as PlacementStart;
    const out = (await (
      await place(first.id, { action: 'submit', token: started.token, answers: [2, 2, 2, 2, 2] })
    ).json()) as PlacementResult & Record<string, unknown>;
    expect(Object.keys(out).sort()).toEqual(['ok', 'passed', 'score']);
  });
});
