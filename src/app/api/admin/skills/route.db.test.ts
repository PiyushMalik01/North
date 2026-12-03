import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET, POST } from './route';
import { GET as getTrees } from '@/app/api/skills/trees/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import type { AdminTree } from '@/lib/skills/admin';

const post = (body: unknown) => POST(jsonRequest('/api/admin/skills', body), NO_PARAMS);
const asAdmin = async () => signInAs(await createUser('ADMIN'));

const NODE = {
  name: 'Queues',
  description: 'Background work that survives a restart.',
  whyNow: null,
  branchId: null,
  difficulty: 'intermediate',
  estimatedHours: 6,
  xp: 90,
  passPercent: 70,
  topics: ['Retries'],
};
const LESSON = {
  title: 'Why queues',
  type: 'article',
  url: 'https://example.com/queues',
  body: null,
  source: 'example.com',
  minutes: 12,
};

describe('admin skills: access', () => {
  it('refuses a signed-out caller and a student', async () => {
    const { tree } = await createSkillTree();
    const change = { op: 'tree.update', id: tree.id, data: { published: false } };

    expect((await GET(getRequest('/api/admin/skills'), NO_PARAMS)).status).toBe(401);
    expect((await post(change)).status).toBe(401);

    signInAs(await createUser());
    expect((await GET(getRequest('/api/admin/skills'), NO_PARAMS)).status).toBe(403);
    expect((await post(change)).status).toBe(403);
    expect((await prisma.skillTree.findUniqueOrThrow({ where: { id: tree.id } })).published).toBe(
      true
    );
  });

  it('shows an admin unpublished trees and retired nodes', async () => {
    await asAdmin();
    const { third } = await createSkillTree({ published: false });
    await prisma.skillNode.update({ where: { id: third.id }, data: { retiredAt: new Date() } });

    const res = await GET(getRequest('/api/admin/skills'), NO_PARAMS);
    const { trees } = (await res.json()) as { trees: AdminTree[] };
    expect(trees).toHaveLength(1);
    expect(trees[0].published).toBe(false);
    expect(trees[0].nodes.map((n) => [n.slug, n.retired])).toEqual([
      ['first', false],
      ['second', false],
      ['third', true],
    ]);
    expect(trees[0].nodes[0].lessons).toHaveLength(2);
  });

  it('refuses an operation it does not know and a field it does not expect', async () => {
    await asAdmin();
    const { tree, first } = await createSkillTree();

    expect((await post({ op: 'node.delete', id: first.id })).status).toBe(400);
    expect(
      (await post({ op: 'tree.update', id: tree.id, data: { ownerType: 'COLLEGE' } })).status
    ).toBe(400);
    expect(await prisma.skillNode.count()).toBe(3);
  });
});

describe('admin skills: trees and nodes', () => {
  it('unpublishing a tree hides it from learners', async () => {
    await asAdmin();
    const { tree } = await createSkillTree();

    expect(
      (await post({ op: 'tree.update', id: tree.id, data: { published: false } })).status
    ).toBe(200);
    const res = await getTrees(getRequest('/api/skills/trees'), NO_PARAMS);
    expect((await res.json()).trees).toHaveLength(0);
  });

  it('creates a node at the end of its tree, and refuses a slug already in use', async () => {
    await asAdmin();
    const { tree } = await createSkillTree();
    const data = { treeId: tree.id, slug: 'queues', ...NODE, branchId: tree.branches[0].id };

    const created = await post({ op: 'node.create', data });
    expect(created.status).toBe(200);
    const node = await prisma.skillNode.findUniqueOrThrow({
      where: { id: (await created.json()).id },
    });
    expect(node).toMatchObject({
      slug: 'queues',
      xp: 90,
      difficulty: 'INTERMEDIATE',
      sortOrder: 3,
    });

    expect((await post({ op: 'node.create', data })).status).toBe(409);
    expect((await post({ op: 'node.create', data: { ...data, slug: 'Not A Slug' } })).status).toBe(
      400
    );
  });

  it('will not put a node in a branch of another tree', async () => {
    await asAdmin();
    const { first } = await createSkillTree();
    const other = await createSkillTree();

    const res = await post({
      op: 'node.update',
      id: first.id,
      data: { branchId: other.tree.branches[0].id },
    });
    expect(res.status).toBe(400);
  });

  it('retires a node instead of deleting it, and removes its edges', async () => {
    await asAdmin();
    const { second, third } = await createSkillTree();

    expect((await post({ op: 'node.retire', id: second.id, retired: true })).status).toBe(200);

    expect(
      (await prisma.skillNode.findUniqueOrThrow({ where: { id: second.id } })).retiredAt
    ).not.toBeNull();
    expect(await prisma.skillPrerequisite.count()).toBe(0);
    // The node after it is no longer gated by something a learner cannot see.
    const res = await getTrees(getRequest('/api/skills/trees'), NO_PARAMS);
    const [tree] = (await res.json()).trees;
    expect(tree.nodes.map((n: { slug: string }) => n.slug)).toEqual(['first', 'third']);
    expect(tree.nodes.find((n: { id: string }) => n.id === third.id).state).toBe('open');
  });
});

describe('admin skills: prerequisites', () => {
  it('replaces the set', async () => {
    await asAdmin();
    const { first, third } = await createSkillTree();

    const res = await post({
      op: 'node.setPrerequisites',
      id: third.id,
      prerequisiteIds: [first.id],
    });
    expect(res.status).toBe(200);
    expect(
      (await prisma.skillPrerequisite.findMany({ where: { skillId: third.id } })).map(
        (e) => e.prerequisiteId
      )
    ).toEqual([first.id]);
  });

  it('refuses a loop, however long', async () => {
    await asAdmin();
    const { first, second, third } = await createSkillTree();

    // first <- second <- third already. Making first need third closes a loop.
    expect(
      (await post({ op: 'node.setPrerequisites', id: first.id, prerequisiteIds: [third.id] }))
        .status
    ).toBe(400);
    expect(
      (await post({ op: 'node.setPrerequisites', id: second.id, prerequisiteIds: [second.id] }))
        .status
    ).toBe(400);
    expect(await prisma.skillPrerequisite.count()).toBe(2);
  });

  it('will not give prerequisites to a retired skill', async () => {
    await asAdmin();
    const { first, third } = await createSkillTree();
    await post({ op: 'node.retire', id: third.id, retired: true });

    const res = await post({
      op: 'node.setPrerequisites',
      id: third.id,
      prerequisiteIds: [first.id],
    });
    expect(res.status).toBe(400);
    expect(await prisma.skillPrerequisite.count({ where: { skillId: third.id } })).toBe(0);
  });

  it('refuses a prerequisite from another tree or one that is retired', async () => {
    await asAdmin();
    const { first, third } = await createSkillTree();
    const other = await createSkillTree();
    await prisma.skillNode.update({ where: { id: first.id }, data: { retiredAt: new Date() } });

    expect(
      (await post({ op: 'node.setPrerequisites', id: third.id, prerequisiteIds: [other.first.id] }))
        .status
    ).toBe(400);
    expect(
      (await post({ op: 'node.setPrerequisites', id: third.id, prerequisiteIds: [first.id] }))
        .status
    ).toBe(400);
  });
});

describe('admin skills: lessons', () => {
  it('adds, edits and removes a lesson', async () => {
    await asAdmin();
    const { third } = await createSkillTree();

    const created = await post({ op: 'lesson.create', data: { nodeId: third.id, ...LESSON } });
    expect(created.status).toBe(200);
    const id = (await created.json()).id as string;
    expect(await prisma.learningContent.findUniqueOrThrow({ where: { id } })).toMatchObject({
      type: 'ARTICLE',
      minutes: 12,
      sortOrder: 1,
    });

    await post({ op: 'lesson.update', id, data: { title: 'Queues, briefly', type: 'video' } });
    expect(await prisma.learningContent.findUniqueOrThrow({ where: { id } })).toMatchObject({
      title: 'Queues, briefly',
      type: 'VIDEO',
    });

    expect((await post({ op: 'lesson.delete', id })).status).toBe(200);
    expect(await prisma.learningContent.findUnique({ where: { id } })).toBeNull();
  });

  it('stores origin, status and the explain prompt, and checks their lengths', async () => {
    await asAdmin();
    const { third } = await createSkillTree();
    const extra = {
      origin: 'NORTH',
      status: 'DRAFT',
      explainPrompt: 'Say it simply',
      modelAnswer: 'A queue is FIFO',
    };

    const res = await post({ op: 'lesson.create', data: { nodeId: third.id, ...LESSON, ...extra } });
    expect(res.status).toBe(200);
    const id = (await res.json()).id as string;
    expect(await prisma.learningContent.findUniqueOrThrow({ where: { id } })).toMatchObject({
      origin: 'NORTH',
      status: 'DRAFT',
      explainPrompt: 'Say it simply',
    });

    for (const bad of [
      { explainPrompt: 'x'.repeat(301) },
      { modelAnswer: 'x'.repeat(301) },
      { explainRubric: ['a', 'b', 'c', 'd', 'e'] },
      { explainRubric: ['x'.repeat(201)] },
      { explainRubric: ['  '] },
      { origin: 'HUMAN' },
      { body: 'x'.repeat(20001) },
    ]) {
      expect((await post({ op: 'lesson.update', id, data: bad })).status).toBe(400);
    }
    const ok = await post({
      op: 'lesson.update',
      id,
      data: { body: 'x'.repeat(20000), status: 'PUBLISHED', explainRubric: [' one ', 'two'] },
    });
    expect(ok.status).toBe(200);
    expect((await prisma.learningContent.findUniqueOrThrow({ where: { id } })).explainRubric).toEqual(['one', 'two']);
    const keep = await post({ op: 'lesson.update', id, data: { minutes: 12 } });
    expect(keep.status).toBe(200);
    expect((await prisma.learningContent.findUniqueOrThrow({ where: { id } })).explainRubric).toEqual(['one', 'two']);
  });

  it('sets, replaces and removes a checkpoint, and validates its shape', async () => {
    await asAdmin();
    const { third } = await createSkillTree();
    const cp = { prompt: 'Q?', options: ['a', 'b', 'c', 'd'], answerIndex: 1, explanation: 'Because b.' };
    const res = await post({ op: 'lesson.create', data: { nodeId: third.id, ...LESSON, checkpoint: cp } });
    expect(res.status).toBe(200);
    const id = (await res.json()).id as string;
    const stored = () => prisma.lessonCheckpoint.findUnique({ where: { contentId: id } });
    expect(await stored()).toMatchObject(cp);

    for (const bad of [
      { ...cp, options: ['a', 'b', 'c'] },
      { ...cp, options: ['a', 'b', 'c', 'd', 'e'] },
      { ...cp, options: ['a', 'b', 'c', ''] },
      { ...cp, options: ['a', 'b', 'c', 'x'.repeat(121)] },
      { ...cp, answerIndex: 4 },
      { ...cp, answerIndex: -1 },
      { ...cp, prompt: 'x'.repeat(301) },
      { ...cp, explanation: 'x'.repeat(201) },
      { ...cp, extra: 1 },
    ]) {
      expect((await post({ op: 'lesson.update', id, data: { checkpoint: bad } })).status).toBe(400);
    }

    expect((await post({ op: 'lesson.update', id, data: { title: 'Renamed' } })).status).toBe(200);
    expect(await stored()).not.toBeNull();
    expect((await post({ op: 'lesson.update', id, data: { checkpoint: { ...cp, answerIndex: 3 } } })).status).toBe(200);
    expect((await stored())?.answerIndex).toBe(3);
    expect((await post({ op: 'lesson.update', id, data: { checkpoint: null } })).status).toBe(200);
    expect(await stored()).toBeNull();
  });

  it('drops stored checkpoint answers when the question changes, but not for an explanation edit', async () => {
    await asAdmin();
    const { third } = await createSkillTree();
    const cp = { prompt: 'Q?', options: ['a', 'b', 'c', 'd'], answerIndex: 1, explanation: null };
    const res = await post({ op: 'lesson.create', data: { nodeId: third.id, ...LESSON, checkpoint: cp } });
    const id = (await res.json()).id as string;
    const checkpoint = await prisma.lessonCheckpoint.findUniqueOrThrow({ where: { contentId: id } });
    const learner = await createUser();
    await prisma.checkpointAnswer.create({
      data: { userId: learner.id, checkpointId: checkpoint.id, chosenIndex: 1, correct: true },
    });
    const count = () => prisma.checkpointAnswer.count({ where: { checkpointId: checkpoint.id } });
    const update = (c: unknown) => post({ op: 'lesson.update', id, data: { checkpoint: c } });

    await update({ ...cp, explanation: 'Now explained.' });
    expect(await count()).toBe(1);
    await update({ ...cp, answerIndex: 2 });
    expect(await count()).toBe(0);

    await prisma.checkpointAnswer.create({
      data: { userId: learner.id, checkpointId: checkpoint.id, chosenIndex: 2, correct: true },
    });
    await update(null);
    expect(await count()).toBe(0);
  });

  it('refuses to draft a lesson that learners have finished', async () => {
    const admin = await createUser('ADMIN');
    signInAs(admin);
    const { first } = await createSkillTree();
    const lessonId = first.content[0].id;
    await prisma.userContentProgress.create({ data: { userId: admin.id, contentId: lessonId } });

    const res = await post({ op: 'lesson.update', id: lessonId, data: { status: 'DRAFT' } });
    expect(res.status).toBe(409);
    expect((await prisma.learningContent.findUniqueOrThrow({ where: { id: lessonId } })).status).toBe(
      'PUBLISHED'
    );
  });

  it('refuses a lesson link that is not a web address', async () => {
    await asAdmin();
    const { third } = await createSkillTree();
    for (const url of ['#', 'javascript:alert(1)', 'data:text/html,hi', 'ftp://example.com/a']) {
      const res = await post({ op: 'lesson.create', data: { nodeId: third.id, ...LESSON, url } });
      expect(res.status).toBe(400);
    }
    expect(await prisma.learningContent.count({ where: { skillId: third.id } })).toBe(1);
  });

  it('keeps lesson order unique after a delete', async () => {
    await asAdmin();
    const { first } = await createSkillTree();
    await post({ op: 'lesson.delete', id: first.content[0].id });
    await post({ op: 'lesson.create', data: { nodeId: first.id, ...LESSON } });

    const orders = (await prisma.learningContent.findMany({ where: { skillId: first.id } })).map(
      (l) => l.sortOrder
    );
    expect(new Set(orders).size).toBe(orders.length);
  });
});
