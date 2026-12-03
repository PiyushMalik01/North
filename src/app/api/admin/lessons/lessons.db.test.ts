import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { POST as draft } from './drafts/route';
import { GET as list, POST as act } from './reviews/route';
import { readNode } from '@/lib/skills/service';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { createJsonCompletion, isAIConnected } from '@/lib/ai/openai-client';

vi.mock('@/lib/ai/openai-client', () => ({ isAIConnected: vi.fn(), createJsonCompletion: vi.fn() }));
const connected = vi.mocked(isAIConnected);
const completion = vi.mocked(createJsonCompletion);

const postDraft = (body: unknown) => draft(jsonRequest('/api/admin/lessons/drafts', body), NO_PARAMS);
const postAct = (body: unknown) => act(jsonRequest('/api/admin/lessons/reviews', body), NO_PARAMS);
const queue = async () =>
  ((await (await list(getRequest('/api/admin/lessons/reviews'), NO_PARAMS)).json()) as {
    items: { id: string; helpful: number; notHelpful: number; reasons: string[] }[];
  }).items;

const GOOD = JSON.stringify({
  body: 'A study note. '.repeat(30),
  explainPrompt: 'Explain it in your own words.',
  modelAnswer: 'A short model answer.',
});

async function setup() {
  signInAs(await createUser('ADMIN'));
  const { tree, first } = await createSkillTree();
  return { tree, node: first };
}
async function addDraft(skillId: string) {
  return prisma.learningContent.create({
    data: { skillId, title: 'Draft', type: 'NOTE', body: 'Text', status: 'DRAFT', origin: 'AI', key: `d${Math.random()}` },
  });
}
async function mark(contentId: string, helpful: boolean, n = 1, createdAt = new Date()) {
  for (let i = 0; i < n; i++) {
    const user = await createUser();
    await prisma.lessonFeedback.create({
      data: { userId: user.id, contentId, helpful, reason: helpful ? null : `bad ${i}`, createdAt },
    });
  }
}

beforeEach(() => {
  connected.mockReset().mockResolvedValue(true);
  completion.mockReset().mockResolvedValue(GOOD);
});

describe('admin lessons: access', () => {
  it('refuses a signed-out caller and a student on every handler', async () => {
    const body = { id: 'x', action: 'keep' };
    expect((await postDraft({ nodeId: 'x' })).status).toBe(401);
    expect((await list(getRequest('/api/admin/lessons/reviews'), NO_PARAMS)).status).toBe(401);
    expect((await postAct(body)).status).toBe(401);
    signInAs(await createUser());
    expect((await postDraft({ nodeId: 'x' })).status).toBe(403);
    expect((await list(getRequest('/api/admin/lessons/reviews'), NO_PARAMS)).status).toBe(403);
    expect((await postAct(body)).status).toBe(403);
  });
});

describe('admin lessons: drafting', () => {
  it('says so when AI is not connected', async () => {
    const { node } = await setup();
    connected.mockResolvedValue(false);
    expect((await postDraft({ nodeId: node.id })).status).toBe(503);
    expect(completion).not.toHaveBeenCalled();
  });

  it('stores a good note as an AI draft at the end of the node', async () => {
    const { node } = await setup();
    const res = await postDraft({ nodeId: node.id });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    const row = await prisma.learningContent.findUniqueOrThrow({ where: { id } });
    expect([row.type, row.origin, row.status, row.source, row.sortOrder]).toEqual([
      'NOTE', 'AI', 'DRAFT', 'North AI', 2,
    ]);
    expect(row.key).toMatch(/^ai-note-\d+$/);
    expect(completion.mock.calls[0][3]).toBe(2500);
  });

  it('answers 502 for malformed output, and 400 for a stray field', async () => {
    const { node } = await setup();
    completion.mockResolvedValue('not json');
    expect((await postDraft({ nodeId: node.id })).status).toBe(502);
    completion.mockRejectedValue(new Error('network'));
    expect((await postDraft({ nodeId: node.id })).status).toBe(502);
    expect((await postDraft({ nodeId: node.id, extra: 1 })).status).toBe(400);
    expect((await postDraft({ nodeId: 'missing' })).status).toBe(404);
    expect(await prisma.learningContent.count({ where: { origin: 'AI' } })).toBe(0);
  });

  it('limits how often an admin can draft', async () => {
    const { node } = await setup();
    for (let i = 0; i < 5; i++) expect((await postDraft({ nodeId: node.id })).status).toBe(201);
    expect((await postDraft({ nodeId: node.id })).status).toBe(429);
  });
});

describe('admin lessons: review queue', () => {
  it('lists drafts and lessons with two fresh not-helpful marks, and keep clears the flag', async () => {
    const { node } = await setup();
    const d = await addDraft(node.id);
    const [flagged, one] = node.content;
    await mark(flagged.id, false, 2);
    await mark(flagged.id, true, 1);
    await mark(one.id, false, 1);

    const items = await queue();
    expect(items.map((i) => i.id).sort()).toEqual([d.id, flagged.id].sort());
    const f = items.find((i) => i.id === flagged.id)!;
    expect([f.helpful, f.notHelpful, f.reasons.length]).toEqual([1, 2, 2]);

    expect((await postAct({ id: flagged.id, action: 'keep' })).status).toBe(200);
    expect((await queue()).map((i) => i.id)).toEqual([d.id]);
    // The old marks no longer count; two new ones do.
    await mark(flagged.id, false, 2, new Date(Date.now() + 60_000));
    expect((await queue()).map((i) => i.id)).toContain(flagged.id);
  });

  it('ignores marks older than the last review', async () => {
    const { node } = await setup();
    const lesson = node.content[0];
    await mark(lesson.id, false, 3, new Date(Date.now() - 60_000));
    await prisma.learningContent.update({ where: { id: lesson.id }, data: { reviewedAt: new Date() } });
    expect(await queue()).toHaveLength(0);
  });
});

describe('admin lessons: acting', () => {
  it('publish applies edits and shows the lesson to students', async () => {
    const { tree, node } = await setup();
    const d = await addDraft(node.id);
    const student = await createUser();
    const read = async () => (await readNode(student.id, node.id, tree.slug)).lessons.map((c) => c.id);
    expect(await read()).not.toContain(d.id);

    expect((await postAct({ id: d.id, action: 'publish', title: 'Better title' })).status).toBe(200);
    expect(await read()).toContain(d.id);
    const row = await prisma.learningContent.findUniqueOrThrow({ where: { id: d.id } });
    expect([row.title, row.status, row.reviewedAt !== null]).toEqual(['Better title', 'PUBLISHED', true]);
  });

  it('rejects a draft, refuses a published lesson, and 404s a missing one', async () => {
    const { node } = await setup();
    const d = await addDraft(node.id);
    expect((await postAct({ id: d.id, action: 'reject' })).status).toBe(200);
    expect(await prisma.learningContent.count({ where: { id: d.id } })).toBe(0);
    expect((await postAct({ id: node.content[0].id, action: 'reject' })).status).toBe(409);
    expect(await prisma.learningContent.count({ where: { id: node.content[0].id } })).toBe(1);
    expect((await postAct({ id: d.id, action: 'reject' })).status).toBe(404);
  });

  it('refuses keep on a draft and on a published lesson that is not flagged', async () => {
    const { node } = await setup();
    const d = await addDraft(node.id);
    expect((await postAct({ id: d.id, action: 'keep' })).status).toBe(409);
    expect((await postAct({ id: node.content[0].id, action: 'keep' })).status).toBe(409);
    expect((await postAct({ id: d.id, action: 'publish', body: '' })).status).toBe(400);
  });

  it('lets only one of two simultaneous admins win', async () => {
    const { node } = await setup();
    const d = await addDraft(node.id);
    const results = await Promise.all([
      postAct({ id: d.id, action: 'publish' }),
      postAct({ id: d.id, action: 'reject' }),
      postAct({ id: d.id, action: 'publish' }),
    ]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409 || s === 404)).toHaveLength(2);
  });

  it('answers 409 when the item was already handled', async () => {
    const { node } = await setup();
    const d = await addDraft(node.id);
    expect((await postAct({ id: d.id, action: 'publish' })).status).toBe(200);
    expect((await postAct({ id: d.id, action: 'publish' })).status).toBe(409);
  });
});
