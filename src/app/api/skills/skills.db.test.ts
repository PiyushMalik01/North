import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET as getTrees } from './trees/route';
import { GET as getNode } from './[id]/route';
import { POST as postStart } from './[id]/start/route';
import { POST as postLesson } from './[id]/lessons/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import type { SkillNodeDetail, SkillTreeDTO } from '@/lib/skills/types';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const trees = async (query = '') => {
  const res = await getTrees(getRequest(`/api/skills/trees${query}`), NO_PARAMS);
  return { res, body: (await res.json()) as { trees: SkillTreeDTO[] } };
};
const node = async (id: string, query = '') => {
  const res = await getNode(getRequest(`/api/skills/${id}${query}`), ctx(id));
  return { res, body: (await res.json()) as { node: SkillNodeDetail } };
};
const start = (id: string, body: unknown = {}) =>
  postStart(jsonRequest(`/api/skills/${id}/start`, body), ctx(id));
const lesson = (id: string, body: unknown) =>
  postLesson(jsonRequest(`/api/skills/${id}/lessons`, body), ctx(id));

const stateOf = (tree: SkillTreeDTO, slug: string) =>
  tree.nodes.find((n) => n.slug === slug)!.state;
const xpOf = async (userId: string) =>
  (await prisma.userProfile.findUnique({ where: { userId } }))?.xp ?? 0;

describe('GET /api/skills/trees', () => {
  it('refuses an anonymous caller', async () => {
    await createSkillTree();
    expect((await trees()).res.status).toBe(401);
  });

  it('opens only the root for a new learner', async () => {
    signInAs(await createUser());
    await createSkillTree();

    const { res, body } = await trees();
    expect(res.status).toBe(200);
    expect(body.trees).toHaveLength(1);
    const [tree] = body.trees;
    expect(tree.nodes.map((n) => [n.slug, n.state, n.tier])).toEqual([
      ['first', 'open', 0],
      ['second', 'locked', 1],
      ['third', 'locked', 2],
    ]);
    expect(tree.branches).toHaveLength(1);
    expect(tree.totals).toEqual({ nodes: 3, done: 0, cleared: 0 });
  });

  it('hides unpublished trees and retired nodes', async () => {
    signInAs(await createUser());
    await createSkillTree({ published: false });
    const { third } = await createSkillTree();
    await prisma.skillNode.update({ where: { id: third.id }, data: { retiredAt: new Date() } });

    const { body } = await trees();
    expect(body.trees).toHaveLength(1);
    expect(body.trees[0].nodes.map((n) => n.slug)).toEqual(['first', 'second']);
  });

  it('filters by kind and rejects a kind it does not know', async () => {
    signInAs(await createUser());
    const { tree } = await createSkillTree();
    await prisma.skillTree.update({ where: { id: tree.id }, data: { kind: 'SUBJECT' } });

    expect((await trees('?kind=skill')).body.trees).toHaveLength(0);
    expect((await trees('?kind=subject')).body.trees).toHaveLength(1);
    expect((await trees('?kind=everything')).res.status).toBe(400);
  });

  it("shows each learner their own state, not the last caller's", async () => {
    const { first } = await createSkillTree();
    const ana = await createUser();
    const ben = await createUser();

    signInAs(ana);
    for (const l of first.content) await lesson(first.id, { contentId: l.id, done: true });
    expect(stateOf((await trees()).body.trees[0], 'second')).toBe('open');

    signInAs(ben);
    expect(stateOf((await trees()).body.trees[0], 'second')).toBe('locked');
  });

  it('shows a completed node as done and its dependents as open', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    // Section 2 writes this row when an assessment is passed.
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date() },
    });

    const [tree] = (await trees()).body.trees;
    expect(stateOf(tree, 'first')).toBe('done');
    expect(stateOf(tree, 'second')).toBe('open');
    expect(tree.totals.done).toBe(1);
  });
});

describe('GET /api/skills/[id]', () => {
  it('refuses an anonymous caller', async () => {
    const { first } = await createSkillTree();
    expect((await node(first.id)).res.status).toBe(401);
  });

  it('finds a node by id or by slug and returns its lessons and neighbours', async () => {
    signInAs(await createUser());
    const { tree, second } = await createSkillTree();

    const byId = await node(second.id);
    const bySlug = await node('second', `?tree=${tree.slug}`);
    expect(byId.res.status).toBe(200);
    expect(bySlug.body.node.id).toBe(second.id);

    const detail = byId.body.node;
    expect(detail).toMatchObject({ state: 'locked', xp: 150, passPercent: 70, lessonsTotal: 1 });
    expect(detail.tree.slug).toBe(tree.slug);
    expect(detail.branch?.slug).toBe('core');
    expect(detail.lessons).toEqual([
      expect.objectContaining({ title: 'Lesson 1', completed: false }),
    ]);
    expect(detail.prerequisites.map((p) => [p.slug, p.state])).toEqual([['first', 'open']]);
    expect(detail.dependents.map((d) => d.slug)).toEqual(['third']);
  });

  it('answers 404 for a node that is missing, retired or in an unpublished tree', async () => {
    signInAs(await createUser());
    const { first } = await createSkillTree();
    const hidden = await createSkillTree({ published: false });
    await prisma.skillNode.update({ where: { id: first.id }, data: { retiredAt: new Date() } });

    expect((await node('nope')).res.status).toBe(404);
    expect((await node(first.id)).res.status).toBe(404);
    expect((await node(hidden.first.id)).res.status).toBe(404);
  });
});

describe('POST /api/skills/[id]/start', () => {
  it('refuses an anonymous caller', async () => {
    const { first } = await createSkillTree();
    expect((await start(first.id)).status).toBe(401);
    expect(await prisma.userSkillProgress.count()).toBe(0);
  });

  it('puts an open node in progress, once, and awards nothing', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();

    const res = await start(first.id);
    expect(res.status).toBe(200);
    expect((await res.json()).node.state).toBe('in-progress');

    const row = await prisma.userSkillProgress.findFirstOrThrow({ where: { userId: user.id } });
    await start(first.id);
    const again = await prisma.userSkillProgress.findMany({ where: { userId: user.id } });
    expect(again).toHaveLength(1);
    expect(again[0].startedAt).toEqual(row.startedAt);
    expect(await xpOf(user.id)).toBe(0);
  });

  it('will not start a node whose prerequisites are not cleared', async () => {
    signInAs(await createUser());
    const { second } = await createSkillTree();

    const res = await start(second.id);
    expect(res.status).toBe(409);
    expect(await prisma.userSkillProgress.count()).toBe(0);
  });

  it('refuses a body that tries to set state or XP', async () => {
    signInAs(await createUser());
    const { first } = await createSkillTree();

    expect((await start(first.id, { status: 'COMPLETED', xp: 5000 })).status).toBe(400);
    expect(await prisma.userSkillProgress.count()).toBe(0);
  });

  it('answers 404 for a node that does not exist', async () => {
    signInAs(await createUser());
    expect((await start('missing')).status).toBe(404);
  });
});

describe('POST /api/skills/[id]/lessons', () => {
  it('refuses an anonymous caller', async () => {
    const { first } = await createSkillTree();
    const res = await lesson(first.id, { contentId: first.content[0].id, done: true });
    expect(res.status).toBe(401);
    expect(await prisma.userContentProgress.count()).toBe(0);
  });

  it('pays a fixed 10 XP once per lesson and takes it back when un-ticked', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    const contentId = first.content[0].id;

    const ticked = await lesson(first.id, { contentId, done: true });
    expect(ticked.status).toBe(200);
    const body = await ticked.json();
    expect(body.progress.xp).toBe(10);
    expect(body.node).toMatchObject({ state: 'in-progress', lessonsDone: 1, cleared: false });

    await lesson(first.id, { contentId, done: true });
    expect(await xpOf(user.id)).toBe(10);

    await lesson(first.id, { contentId, done: false });
    await lesson(first.id, { contentId, done: false });
    expect(await xpOf(user.id)).toBe(0);
  });

  it('opens the next node when every lesson is finished, without marking this one done', async () => {
    signInAs(await createUser());
    const { first, second } = await createSkillTree();

    for (const l of first.content) await lesson(first.id, { contentId: l.id, done: true });

    const [tree] = (await trees()).body.trees;
    expect(stateOf(tree, 'first')).toBe('in-progress');
    expect(stateOf(tree, 'second')).toBe('open');
    expect(stateOf(tree, 'third')).toBe('locked');
    expect(tree.totals).toEqual({ nodes: 3, done: 0, cleared: 1 });

    // Un-ticking closes it again: the state is derived, never remembered.
    await lesson(first.id, { contentId: first.content[0].id, done: false });
    expect((await node(second.id)).body.node.state).toBe('locked');
  });

  it('will not tick a lesson on a locked node', async () => {
    signInAs(await createUser());
    const { second } = await createSkillTree();

    const res = await lesson(second.id, { contentId: second.content[0].id, done: true });
    expect(res.status).toBe(409);
    expect(await prisma.userContentProgress.count()).toBe(0);
  });

  it('lets a lesson be handed back after its node has locked again', async () => {
    const user = await createUser();
    signInAs(user);
    const { first, second } = await createSkillTree();
    for (const l of first.content) await lesson(first.id, { contentId: l.id, done: true });
    await lesson(second.id, { contentId: second.content[0].id, done: true });
    expect(await xpOf(user.id)).toBe(30);

    // Un-ticking a lesson of the first node locks the second one again.
    await lesson(first.id, { contentId: first.content[0].id, done: false });
    const res = await lesson(second.id, { contentId: second.content[0].id, done: false });

    expect(res.status).toBe(200);
    expect(await xpOf(user.id)).toBe(10);
  });

  it('pays once when the same lesson is ticked by several requests at the same moment', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    const body = { contentId: first.content[0].id, done: true };

    const results = await Promise.all(Array.from({ length: 5 }, () => lesson(first.id, body)));

    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(await xpOf(user.id)).toBe(10);
    expect(await prisma.userContentProgress.count()).toBe(1);
  });

  it('leaves a completed node completed when it is started or studied again', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date() },
    });

    expect((await start(first.id)).status).toBe(200);
    await lesson(first.id, { contentId: first.content[0].id, done: true });

    const row = await prisma.userSkillProgress.findFirstOrThrow({ where: { userId: user.id } });
    expect(row.status).toBe('COMPLETED');
    expect(row.startedAt).not.toBeNull();
    expect((await node(first.id)).body.node.state).toBe('done');
  });

  it('will not tick a lesson that belongs to another node', async () => {
    signInAs(await createUser());
    const { first, second } = await createSkillTree();

    const res = await lesson(first.id, { contentId: second.content[0].id, done: true });
    expect(res.status).toBe(404);
  });

  it('refuses an XP amount or a missing field from the client', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    const contentId = first.content[0].id;

    expect((await lesson(first.id, { contentId, done: true, xp: 99999 })).status).toBe(400);
    expect((await lesson(first.id, { contentId })).status).toBe(400);
    expect(await xpOf(user.id)).toBe(0);
  });
});
