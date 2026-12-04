import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isAIConnected } from '@/lib/ai/openai-client';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { prisma } from '@/lib/prisma';
import { readNode } from '@/lib/skills/service';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import * as checkpointRoute from './[id]/checkpoint/route';
import * as explainRoute from './[id]/explain/route';

vi.mock('@/lib/assessments/rubric', () => ({ scoreReasoning: vi.fn() }));
vi.mock('@/lib/ai/openai-client', () => ({ isAIConnected: vi.fn() }));
const mark = vi.mocked(scoreReasoning);
beforeEach(() => {
  mark.mockReset().mockResolvedValue(null);
  vi.mocked(isAIConnected).mockReset().mockResolvedValue(false);
});

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (handler: typeof checkpointRoute.POST, id: string, body: unknown) =>
  handler(
    new Request(`http://localhost/api/lessons/${id}/x`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    ctx(id)
  );
const answer = (id: string, choice: unknown) => post(checkpointRoute.POST, id, { choice });
const explain = (id: string, body: unknown) => post(explainRoute.POST, id, body);
const xpOf = async (userId: string) =>
  (await prisma.userProfile.findUnique({ where: { userId } }))?.xp ?? 0;

async function setup() {
  const user = await createUser();
  signInAs(user);
  const tree = await createSkillTree();
  const lesson = tree.first.content[0];
  await prisma.lessonCheckpoint.create({
    data: {
      contentId: lesson.id,
      prompt: 'Q?',
      options: ['a', 'b', 'c', 'd'],
      answerIndex: 2,
      explanation: 'Because c.',
    },
  });
  await prisma.learningContent.update({
    where: { id: lesson.id },
    data: { explainPrompt: 'Explain it', modelAnswer: 'The model answer' },
  });
  return { user, tree, id: lesson.id };
}

describe('POST /api/lessons/[id]/checkpoint', () => {
  it('refuses a signed-out caller and a bad body', async () => {
    const { id } = await setup();
    expect((await answer(id, -1)).status).toBe(400);
    expect((await answer(id, 1.5)).status).toBe(400);
    expect((await answer(id, 4)).status).toBe(400);
    expect((await post(checkpointRoute.POST, id, { choice: 1, xp: 99 })).status).toBe(400);
    signOut();
    expect((await answer(id, 1)).status).toBe(401);
  });

  it('answers 404 for a draft lesson, a lesson without a checkpoint and an unknown id', async () => {
    const { tree, id } = await setup();
    expect((await answer(tree.first.content[1].id, 0)).status).toBe(404);
    expect((await answer('nope', 0)).status).toBe(404);
    await prisma.learningContent.update({ where: { id }, data: { status: 'DRAFT' } });
    expect((await answer(id, 0)).status).toBe(404);
  });

  it('refuses a locked skill with 409', async () => {
    const { tree } = await setup();
    const locked = tree.second.content[0];
    await prisma.lessonCheckpoint.create({
      data: { contentId: locked.id, prompt: 'Q?', options: ['a', 'b', 'c', 'd'], answerIndex: 0 },
    });
    expect((await answer(locked.id, 0)).status).toBe(409);
  });

  it('pays 2 XP once for a correct first answer and grades the rest for free', async () => {
    const { user, id } = await setup();
    const res = await answer(id, 2);
    expect(await res.json()).toMatchObject({ correct: true, answerIndex: 2, explanation: 'Because c.', xp: 2 });
    expect((await (await answer(id, 2)).json()).xp).toBe(0);
    // A later pick returns what was stored, not a grade of the new choice.
    expect(await (await answer(id, 0)).json()).toMatchObject({ chosenIndex: 2, correct: true, xp: 0 });
    expect(await xpOf(user.id)).toBe(2);
    const stored = await prisma.checkpointAnswer.findMany({ where: { userId: user.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0].chosenIndex).toBe(2);
  });

  it('pays nothing for a wrong first answer, and a later correct one still pays nothing', async () => {
    const { user, id } = await setup();
    expect((await (await answer(id, 0)).json()).xp).toBe(0);
    expect(await (await answer(id, 2)).json()).toMatchObject({ chosenIndex: 0, correct: false, xp: 0 });
    expect(await xpOf(user.id)).toBe(0);
  });

  it('pays once when first answers arrive together', async () => {
    const { user, id } = await setup();
    const results = await Promise.all([answer(id, 2), answer(id, 2), answer(id, 2)]);
    const paid = (await Promise.all(results.map((r) => r.json()))).map((b) => b.xp);
    expect(paid.filter((x) => x === 2)).toHaveLength(1);
    expect(await xpOf(user.id)).toBe(2);
  });

  it('serves the stored answer back, and only to its owner', async () => {
    const { id } = await setup();
    await answer(id, 1);
    const get = () => checkpointRoute.GET(new Request('http://localhost/x'), ctx(id));
    expect(await (await get()).json()).toMatchObject({
      answer: { chosenIndex: 1, correct: false, answerIndex: 2 },
    });
    signInAs(await createUser());
    expect(await (await get()).json()).toEqual({ answer: null });
  });

  it('keeps the answer out of the page payload', async () => {
    const { tree } = await setup();
    const node = await readNode(null, tree.first.slug, tree.tree.slug);
    const json = JSON.stringify(node.lessons);
    expect(json).toContain('Q?');
    expect(json).not.toContain('answerIndex');
    expect(json).not.toContain('Because c.');
    expect(json).not.toContain('The model answer');
    expect(node.lessons[0].explainPrompt).toBe('Explain it');
  });
});

describe('POST /api/lessons/[id]/explain', () => {
  it('refuses a signed-out caller and a bad body', async () => {
    const { id } = await setup();
    expect((await explain(id, { text: '', gotIt: true })).status).toBe(400);
    expect((await explain(id, { text: '   ', gotIt: true })).status).toBe(400);
    expect((await explain(id, { text: 'x'.repeat(201), gotIt: true })).status).toBe(400);
    expect((await explain(id, { text: 'x', gotIt: 'yes' })).status).toBe(400);
    expect((await explain(id, { text: 'x', gotIt: true, xp: 5 })).status).toBe(400);
    signOut();
    expect((await explain(id, { text: 'x', gotIt: true })).status).toBe(401);
  });

  it('answers 404 for a draft, a lesson without a model answer and an unknown id', async () => {
    const { tree, id } = await setup();
    expect((await explain(tree.first.content[1].id, { text: 'x', gotIt: true })).status).toBe(404);
    expect((await explain('nope', { text: 'x', gotIt: true })).status).toBe(404);
    await prisma.learningContent.update({ where: { id }, data: { status: 'DRAFT' } });
    expect((await explain(id, { text: 'x', gotIt: true })).status).toBe(404);
  });

  it('refuses a locked skill with 409', async () => {
    const { tree } = await setup();
    const locked = tree.second.content[0];
    await prisma.learningContent.update({ where: { id: locked.id }, data: { modelAnswer: 'm' } });
    expect((await explain(locked.id, { text: 'x', gotIt: true })).status).toBe(409);
  });

  it('reveals the model answer and pays 2 XP once, even when posted twice', async () => {
    const { user, id } = await setup();
    const reveal = await explain(id, { text: '  my words ', gotIt: false });
    expect(await reveal.json()).toMatchObject({ modelAnswer: 'The model answer', xp: 0 });
    const first = await explain(id, { text: 'my words', gotIt: true });
    expect(await first.json()).toMatchObject({ xp: 2 });
    expect((await (await explain(id, { text: 'again', gotIt: true })).json()).xp).toBe(0);
    expect(await xpOf(user.id)).toBe(2);
    const saved = await prisma.lessonExplanation.findFirstOrThrow({ where: { userId: user.id } });
    expect(saved.text).toBe('again');
  });

  it('pays once for parallel posts', async () => {
    const { user, id } = await setup();
    await explain(id, { text: 'x', gotIt: false });
    await Promise.all([1, 2, 3].map(() => explain(id, { text: 'x', gotIt: true })));
    expect(await xpOf(user.id)).toBe(2);
  });

  it('pays nothing when the very first post already says "got it"', async () => {
    const { user, id } = await setup();
    expect(await (await explain(id, { text: 'x', gotIt: true })).json()).toMatchObject({ xp: 0 });
    expect(await xpOf(user.id)).toBe(0);
    expect((await (await explain(id, { text: 'x', gotIt: true })).json()).xp).toBe(2);
  });

  it('pays nothing for "not yet", then 2 for a later "I got it"', async () => {
    const { user, id } = await setup();
    expect((await (await explain(id, { text: 'x', gotIt: false })).json()).xp).toBe(0);
    expect(await xpOf(user.id)).toBe(0);
    expect((await (await explain(id, { text: 'x', gotIt: true })).json()).xp).toBe(2);
  });
});

describe('AI-marked Say it straight', () => {
  const verdict = (scorePercent: number, confidence: number) => ({
    scorePercent,
    confidence,
    feedback: 'Close.',
  });

  it('pays 5 on a pass, once, and the self-check then pays nothing', async () => {
    const { user, id } = await setup();
    mark.mockResolvedValue(verdict(80, 0.9));
    const first = await (await explain(id, { text: 'mine', gotIt: false })).json();
    expect(first).toMatchObject({ xp: 5, modelAnswer: 'The model answer', ai: { score: 80, passed: true, feedback: 'Close.' } });
    expect(mark.mock.calls[0][0]).toMatchObject({
      prompt: 'Explain it',
      rubric: ['Says the same as: The model answer'],
      answer: 'mine',
    });
    const later = await (await explain(id, { text: 'again', gotIt: true })).json();
    expect(later).toMatchObject({ xp: 0, ai: { passed: true } });
    expect(mark).toHaveBeenCalledTimes(1);
    expect(await xpOf(user.id)).toBe(5);
  });

  it('uses the lesson rubric when it has one', async () => {
    const { id } = await setup();
    await prisma.learningContent.update({ where: { id }, data: { explainRubric: ['point a'] } });
    mark.mockResolvedValue(verdict(10, 0.9));
    await explain(id, { text: 'x', gotIt: false });
    expect(mark.mock.calls[0][0].rubric).toEqual(['point a']);
  });

  it('a fail and an unsure pass both fall back to the 2 XP self-check', async () => {
    for (const v of [verdict(40, 0.9), verdict(90, 0.6)]) {
      const { user, id } = await setup();
      mark.mockResolvedValue(v);
      const first = await (await explain(id, { text: 'x', gotIt: false })).json();
      expect(first).toMatchObject({ xp: 0, modelAnswer: 'The model answer', ai: { passed: false } });
      const second = await (await explain(id, { text: 'changed', gotIt: true })).json();
      expect(second.xp).toBe(2);
      expect(second.text).toBe('x');
      expect(await xpOf(user.id)).toBe(2);
    }
  });

  it('behaves as before when the marker returns nothing', async () => {
    const { user, id } = await setup();
    const first = await (await explain(id, { text: 'x', gotIt: false })).json();
    expect(first.ai).toBeUndefined();
    expect((await (await explain(id, { text: 'x', gotIt: true })).json()).xp).toBe(2);
    expect(await xpOf(user.id)).toBe(2);
  });

  it('marks only the creating post, even when the first mark was null', async () => {
    const { id } = await setup();
    await explain(id, { text: 'x', gotIt: false });
    mark.mockResolvedValue(verdict(90, 0.9));
    await explain(id, { text: 'y', gotIt: false });
    expect(mark).toHaveBeenCalledTimes(1);
  });

  it('calls the marker once and pays at most 5 for concurrent first posts', async () => {
    const { user, id } = await setup();
    mark.mockResolvedValue(verdict(90, 0.9));
    await Promise.all([1, 2, 3].map(() => explain(id, { text: 'x', gotIt: false })));
    expect(mark).toHaveBeenCalledTimes(1);
    expect(await xpOf(user.id)).toBe(5);
  });

  it('pays only the 2 XP self-check when "I got it" lands while the mark is pending', async () => {
    const { user, id } = await setup();
    let release: (v: ReturnType<typeof verdict>) => void = () => undefined;
    mark.mockReturnValue(new Promise((r) => (release = r)));
    const first = explain(id, { text: 'x', gotIt: false });
    await vi.waitFor(async () => expect(await prisma.lessonExplanation.count({ where: { userId: user.id } })).toBe(1));
    await explain(id, { text: 'x', gotIt: true });
    release(verdict(90, 0.9));
    await first;
    expect(await xpOf(user.id)).toBe(2);
  });

  it('keeps a marked sentence when the learner posts different words', async () => {
    const { user, id } = await setup();
    mark.mockResolvedValue(verdict(90, 0.9));
    await explain(id, { text: 'A', gotIt: false });
    await explain(id, { text: 'B', gotIt: false });
    const row = await prisma.lessonExplanation.findFirstOrThrow({ where: { userId: user.id } });
    expect(row.text).toBe('A');
  });

  it('does not mark a first post that already says "got it"', async () => {
    await setup().then(({ id }) => explain(id, { text: 'x', gotIt: true }));
    expect(mark).not.toHaveBeenCalled();
  });

  it('limits only markable posts: 429 on the 11th with AI on, never with AI off', async () => {
    const { id } = await setup();
    for (let i = 0; i < 11; i++) expect((await explain(id, { text: 'x', gotIt: false })).status).toBe(200);
    vi.mocked(isAIConnected).mockResolvedValue(true);
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await explain(id, { text: 'x', gotIt: false })).status);
    expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true);
    expect(statuses[10]).toBe(429);
    expect(mark).toHaveBeenCalledTimes(1);
  });

  it('refuses a locked node before marking', async () => {
    const { tree } = await setup();
    const locked = tree.second.content[0];
    await prisma.learningContent.update({ where: { id: locked.id }, data: { modelAnswer: 'm', explainPrompt: 'p' } });
    expect((await explain(locked.id, { text: 'x', gotIt: false })).status).toBe(409);
    expect(mark).not.toHaveBeenCalled();
  });
});

describe('Say it straight by voice', () => {
  const spoken = 'word '.repeat(70).trim();

  it('takes a 20 second transcript, keeps it as text and logs how it arrived', async () => {
    const { user, id } = await setup();
    expect(spoken.length).toBeGreaterThan(200);
    expect((await explain(id, { text: spoken, gotIt: false })).status).toBe(400);
    expect((await explain(id, { text: 'x'.repeat(401), gotIt: false, via: 'voice' })).status).toBe(400);
    expect((await explain(id, { text: 'x', gotIt: false, via: 'phone' })).status).toBe(400);
    expect((await explain(id, { text: spoken, gotIt: false, via: 'voice' })).status).toBe(200);
    expect((await (await explain(id, { text: 'again', gotIt: true, via: 'voice' })).json()).xp).toBe(2);
    expect(await xpOf(user.id)).toBe(2);
    const log = await prisma.activityLog.findFirstOrThrow({ where: { userId: user.id, action: 'lesson.explain' } });
    expect(log.details).toMatchObject({ via: 'voice' });
  });

  it('marks it the same way and logs the AI pass with its route', async () => {
    const { user, id } = await setup();
    mark.mockResolvedValue({ scorePercent: 80, confidence: 0.9, feedback: 'Close.' });
    const first = await (await explain(id, { text: spoken, gotIt: false, via: 'voice' })).json();
    expect(first).toMatchObject({ xp: 5, ai: { passed: true } });
    expect(mark.mock.calls[0][0].answer).toBe(spoken);
    const log = await prisma.activityLog.findFirstOrThrow({ where: { userId: user.id, action: 'lesson.explain.ai' } });
    expect(log.details).toMatchObject({ via: 'voice' });
  });

  it('logs text when via is left out', async () => {
    const { user, id } = await setup();
    await explain(id, { text: 'x', gotIt: false });
    await explain(id, { text: 'x', gotIt: true });
    const log = await prisma.activityLog.findFirstOrThrow({ where: { userId: user.id, action: 'lesson.explain' } });
    expect(log.details).toMatchObject({ via: 'text' });
  });
});
