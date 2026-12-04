import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { POST as generate, GET as list } from './route';
import { PATCH as decide } from './[id]/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { createJsonCompletion, isAIConnected } from '@/lib/ai/openai-client';
import { mockPool } from '@/lib/assessments/mock';
import { choiceWhere } from '@/lib/play/choice';

vi.mock('@/lib/ai/openai-client', () => ({ isAIConnected: vi.fn(), createJsonCompletion: vi.fn() }));
const connected = vi.mocked(isAIConnected);
const completion = vi.mocked(createJsonCompletion);

const item = (prompt: string, over: Record<string, unknown> = {}) => ({
  prompt,
  options: ['one', 'two', 'three', 'four'],
  answerIndex: 1,
  explanation: 'Because two.',
  ...over,
});
const reply = (...qs: unknown[]) => JSON.stringify({ questions: qs });

const post = (body: unknown) => generate(jsonRequest('/api/admin/papers/drafts', body), NO_PARAMS);
const get = (qs = '') => list(getRequest(`/api/admin/papers/drafts${qs}`), NO_PARAMS);
const patch = (id: string, body: unknown) =>
  decide(
    new Request('http://localhost/x', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) }
  );

async function setup() {
  const admin = await createUser('ADMIN');
  signInAs(admin);
  const { tree, first } = await createSkillTree();
  const paper = await prisma.paper.create({
    data: {
      slug: `p-${Date.now()}`,
      treeId: tree.id,
      title: 'Paper',
      minutes: 30,
      questions: {
        create: [
          { position: 1, skillId: first.id, kind: 'CHOICE', prompt: 'What is 2 + 2 here?', options: ['3', '4', '5', '6'], answerIndex: 1 },
          { position: 2, kind: 'WRITTEN', prompt: 'No topic question' },
        ],
      },
    },
    include: { questions: { orderBy: { position: 'asc' } } },
  });
  return { admin, tree, node: first, paper };
}
async function pending(skillId: string, n = 1) {
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push(
      await prisma.questionDraft.create({
        data: { skillId, prompt: `Draft ${i}`, options: ['a', 'b', 'c', 'd'], answerIndex: 2, explanation: 'x', createdAt: new Date(1000 * (i + 1)) },
      })
    );
  }
  return rows;
}
const learnerPool = async () => ({
  mock: await prisma.question.count({ where: { ...mockPool } }),
  play: await prisma.question.count({ where: { ...choiceWhere, practice: true } }),
});

beforeEach(() => {
  connected.mockReset().mockResolvedValue(true);
  completion.mockReset();
});

describe('paper drafts: access', () => {
  it('refuses a student on all three routes', async () => {
    signInAs(await createUser());
    expect((await post({ paperId: 'x' })).status).toBe(403);
    expect((await get()).status).toBe(403);
    expect((await patch('x', { action: 'reject' })).status).toBe(403);
  });
});

describe('paper drafts: generating', () => {
  it('says so when AI is not connected', async () => {
    const { paper } = await setup();
    connected.mockResolvedValue(false);
    expect((await post({ paperId: paper.id })).status).toBe(503);
    expect(completion).not.toHaveBeenCalled();
  });

  it('stores PENDING drafts with their links and skips questions with no topic', async () => {
    const { admin, node, paper } = await setup();
    completion.mockResolvedValue(reply(item('What is 3 + 5 in another case?'), item('Which is 7 + 1 in a new case?')));
    const res = await post({ paperId: paper.id, perQuestion: 2 });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ stored: 2 });
    expect(completion).toHaveBeenCalledTimes(1);
    const rows = await prisma.questionDraft.findMany();
    expect(rows.map((r) => [r.status, r.skillId, r.paperId, r.sourceId, r.createdById])).toEqual([
      ['PENDING', node.id, paper.id, paper.questions[0].id, admin.id],
      ['PENDING', node.id, paper.id, paper.questions[0].id, admin.id],
    ]);
  });

  it('keeps good items and drops malformed items and duplicates', async () => {
    const { node, paper } = await setup();
    await prisma.question.create({
      data: { key: 'bank', skillId: node.id, kind: 'QUIZ', prompt: 'In the Bank  already', options: ['a', 'b', 'c', 'd'], answerIndex: 0 },
    });
    completion.mockResolvedValue(
      reply(
        item('  what IS 2 + 2 here? '),
        item('In the bank, ALREADY!'),
        item('A fresh problem about sums'),
        item('a fresh problem about SUMS'),
        item('Bad index problem', { answerIndex: 4 }),
        item('Same options problem', { options: ['x', 'x', 'y', 'z'] }),
        item('Three options only', { options: ['a', 'b', 'c'] }),
        'not an object'
      )
    );
    const body = (await (await post({ paperId: paper.id, perQuestion: 3 })).json()) as { stored: number; dropped: Record<string, number> };
    expect(body.stored).toBe(1);
    expect(body.dropped).toMatchObject({ duplicate: 3, malformed: 4 });
    expect((await prisma.questionDraft.findMany()).map((d) => d.prompt)).toEqual(['A fresh problem about sums']);
  });

  it('keeps a partial failure as 201 with counts', async () => {
    const { node, paper } = await setup();
    const second = await prisma.paperQuestion.create({
      data: { paperId: paper.id, position: 3, skillId: node.id, kind: 'CHOICE', prompt: 'Another one', options: ['a', 'b', 'c', 'd'], answerIndex: 0 },
    });
    completion.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(reply(item('A fresh partial problem')));
    const res = await post({ paperId: paper.id, questionIds: [paper.questions[0].id, second.id] });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ stored: 1, dropped: { ai_failed: 1 } });
  });

  it('makes no model call for a retired topic or a paper with no topic', async () => {
    const { node, paper } = await setup();
    await prisma.skillNode.update({ where: { id: node.id }, data: { retiredAt: new Date() } });
    expect(await (await post({ paperId: paper.id, questionIds: [paper.questions[0].id] })).json()).toMatchObject({ dropped: { topic_retired: 1 } });
    await prisma.paperQuestion.update({ where: { id: paper.questions[0].id }, data: { skillId: null } });
    expect(await (await post({ paperId: paper.id })).json()).toMatchObject({ stored: 0, dropped: { no_topic: 0 } });
    expect(completion).not.toHaveBeenCalled();
  });

  it('survives a failing model call and rejects a question from another paper', async () => {
    const { paper } = await setup();
    completion.mockRejectedValue(new Error('boom'));
    expect((await post({ paperId: paper.id })).status).toBe(502);
    expect(await prisma.questionDraft.count()).toBe(0);
    expect((await post({ paperId: paper.id, questionIds: ['nope'] })).status).toBe(400);
  });
});

describe('paper drafts: the queue', () => {
  it('pages oldest first with topic, paper and source', async () => {
    const { node, paper } = await setup();
    const rows = await pending(node.id, 3);
    await prisma.questionDraft.update({ where: { id: rows[0].id }, data: { paperId: paper.id, sourceId: paper.questions[0].id } });
    const page1 = (await (await get('?status=PENDING')).json()) as { items: { id: string }[]; nextCursor: string | null };
    expect(page1.items.map((i) => i.id)).toEqual(rows.map((r) => r.id));
    expect(page1.nextCursor).toBeNull();
    expect(page1.items[0]).toMatchObject({
      topic: { slug: 'first', name: 'Node first' },
      paper: { id: paper.id, title: 'Paper' },
      sourcePrompt: 'What is 2 + 2 here?',
    });
    expect(page1.items[1]).toMatchObject({ paper: null, sourcePrompt: null });
    expect((await get('?cursor=garbage')).status).toBe(400);
    for (let i = 0; i < 52; i++) {
      await prisma.questionDraft.create({
        data: { skillId: node.id, prompt: `More ${i}`, options: ['a', 'b', 'c', 'd'], answerIndex: 0, createdAt: new Date(10_000 + i) },
      });
    }
    const all = (await prisma.questionDraft.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })).map((d) => d.id);
    const a = (await (await get()).json()) as { items: { id: string }[]; nextCursor: string };
    expect(a.items.map((i) => i.id)).toEqual(all.slice(0, 50));
    // The admin approves the last row of page one; page two must still be the rest.
    expect((await patch(a.items[49].id, { action: 'approve' })).status).toBe(200);
    const b = (await (await get(`?cursor=${a.nextCursor}`)).json()) as { items: { id: string }[]; nextCursor: string | null };
    expect(b.items.map((i) => i.id)).toEqual(all.slice(50));
    expect(b.nextCursor).toBeNull();
  });
});

describe('paper drafts: deciding', () => {
  it('is invisible to learners until approved, then adds exactly one practice question', async () => {
    const { node } = await setup();
    const [d] = await pending(node.id);
    expect(await learnerPool()).toEqual({ mock: 0, play: 0 });
    const res = await patch(d.id, { action: 'approve' });
    expect(res.status).toBe(200);
    expect(await learnerPool()).toEqual({ mock: 1, play: 1 });
    const q = await prisma.question.findUniqueOrThrow({ where: { key: `draft:${d.id}` } });
    expect([q.kind, q.practice, q.skillId, q.answerIndex]).toEqual(['QUIZ', true, node.id, 2]);
    const after = await prisma.questionDraft.findUniqueOrThrow({ where: { id: d.id } });
    expect([after.status, after.questionId]).toEqual(['APPROVED', q.id]);
    expect(after.reviewedAt).not.toBeNull();
  });

  it('applies an edit on approval and refuses a bad edit', async () => {
    const { admin, node } = await setup();
    const [d] = await pending(node.id);
    const edit = item('Edited prompt text', { answerIndex: 3 });
    expect((await patch(d.id, { action: 'approve', edit: { ...edit, options: ['a', 'a', 'b', 'c'] } })).status).toBe(400);
    expect((await patch(d.id, { action: 'approve', edit })).status).toBe(200);
    const q = await prisma.question.findUniqueOrThrow({ where: { key: `draft:${d.id}` } });
    expect([q.prompt, q.answerIndex]).toEqual(['Edited prompt text', 3]);
    expect((await prisma.questionDraft.findUniqueOrThrow({ where: { id: d.id } })).reviewedById).toBe(admin.id);
  });

  it('creates one Question when approved twice at once', async () => {
    const { node } = await setup();
    const [d] = await pending(node.id);
    const codes = (await Promise.all([patch(d.id, { action: 'approve' }), patch(d.id, { action: 'approve' })])).map((r) => r.status);
    expect(codes.sort()).toEqual([200, 409]);
    expect(await prisma.question.count()).toBe(1);
  });

  it('rejects without creating a Question, and a decided draft is 409', async () => {
    const { node } = await setup();
    const [d] = await pending(node.id);
    expect((await patch(d.id, { action: 'reject' })).status).toBe(200);
    expect(await prisma.question.count()).toBe(0);
    expect((await prisma.questionDraft.findUniqueOrThrow({ where: { id: d.id } })).status).toBe('REJECTED');
    expect((await patch(d.id, { action: 'approve' })).status).toBe(409);
    expect((await patch('missing', { action: 'reject' })).status).toBe(404);
  });

  it('refuses to approve on a retired node and leaves the draft pending', async () => {
    const { node } = await setup();
    const [d] = await pending(node.id);
    await prisma.skillNode.update({ where: { id: node.id }, data: { retiredAt: new Date() } });
    expect((await patch(d.id, { action: 'approve' })).status).toBe(409);
    expect((await prisma.questionDraft.findUniqueOrThrow({ where: { id: d.id } })).status).toBe('PENDING');
    expect(await prisma.question.count()).toBe(0);
  });
});
