import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAIConnected } from '@/lib/ai/openai-client';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { playDayStart } from '@/lib/play/rules';
import { prisma } from '@/lib/prisma';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import type { AnswerResult } from '@/lib/play/types';
import { POST as postIssue } from './prompts/route';
import { POST as postPrompt } from './prompts/[id]/route';

vi.mock('@/lib/assessments/rubric', () => ({ scoreReasoning: vi.fn() }));
vi.mock('@/lib/ai/openai-client', () => ({ isAIConnected: vi.fn() }));
const mark = vi.mocked(scoreReasoning);
const connected = vi.mocked(isAIConnected);

const HOUR = 3_600_000;
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const act = (id: string, body: unknown) =>
  postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));
const answer = (id: string, response: unknown) => act(id, { action: 'answer', response });
const typed = 'Nor is wrong about this. The real behaviour is different, and here is the reason in my own words.';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(playDayStart(new Date()).getTime() + 12 * HOUR);
  mark.mockReset().mockResolvedValue(null);
  connected.mockReset().mockResolvedValue(false);
});
afterEach(() => vi.useRealTimers());

async function learner() {
  signInAs(await createUser());
  const tree = await prisma.skillTree.create({
    data: { slug: PRIMARY_TREE_SLUG, name: 'T', description: 'T', category: 'Test', published: true },
  });
  await prisma.skillNode.create({
    data: { slug: 'js-modern', name: 'js', description: 'd', estimatedHours: 1, difficulty: 'BEGINNER', treeId: tree.id },
  });
}

/** Issue a card of `kind`, open it, and return its id and stored row. */
async function opened(kind: string) {
  const issued = await postIssue(jsonRequest('/api/play/prompts', { kind }), NO_PARAMS);
  expect(issued.status).toBe(200);
  const { promptId } = (await issued.json()) as { promptId: string };
  expect((await act(promptId, { action: 'open' })).status).toBe(200);
  return { id: promptId, row: await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } }) };
}

describe('DUET', () => {
  it('keeps the key out of the payload and pays 3 only for the right pick and reason', async () => {
    await learner();
    const { id, row } = await opened('DUET');
    const payload = row.payload as { a: string; b: string; reasons: string[] };
    expect(Object.keys(payload).sort()).toEqual(['a', 'b', 'reasons', 'task']);
    expect(payload.reasons).toHaveLength(3);
    const key = row.answer as { pick: 'a' | 'b'; reason: number; explanation: string };
    expect(JSON.stringify(row.payload)).not.toContain(key.explanation);

    const wrongReason = { pick: key.pick, reason: (key.reason + 1) % 3 };
    const miss = (await (await answer(id, wrongReason)).json()) as AnswerResult;
    expect(miss).toMatchObject({ correct: false, xp: 0 });
    expect(miss.reveal).toMatchObject({ pick: key.pick, reason: key.reason, explanation: key.explanation });
  });

  it('pays 3 for both right, and refuses a bad body', async () => {
    await learner();
    const { id, row } = await opened('DUET');
    const key = row.answer as { pick: 'a' | 'b'; reason: number };
    expect((await answer(id, { pick: 'c', reason: 0 })).status).toBe(400);
    expect((await answer(id, { pick: 'a', reason: 0, xp: 9 })).status).toBe(400);
    const hit = (await (await answer(id, { pick: key.pick, reason: key.reason })).json()) as AnswerResult;
    expect(hit).toMatchObject({ correct: true, xp: 3 });
  });
});

describe('STITCH', () => {
  it('offers a typed answer only when AI is connected, and hides the key', async () => {
    await learner();
    const off = await opened('STITCH');
    expect((off.row.payload as { typed: boolean }).typed).toBe(false);
    expect(Object.keys(off.row.payload as object).sort()).toEqual(['replies', 'take', 'typed']);
    connected.mockResolvedValue(true);
    const on = await opened('STITCH');
    expect((on.row.payload as { typed: boolean }).typed).toBe(true);
  });

  it('marks a scripted reply against the key and pays 3 for the right one', async () => {
    await learner();
    const { id, row } = await opened('STITCH');
    const key = row.answer as { answerIndex: number; explanation: string };
    const wrong = (await (await answer(id, { reply: (key.answerIndex + 1) % 4 })).json()) as AnswerResult;
    expect(wrong).toMatchObject({ correct: false, xp: 0 });
    expect(wrong.reveal).toMatchObject({ answerIndex: key.answerIndex, explanation: key.explanation });
  });

  it('pays 3 for the right reply', async () => {
    await learner();
    const { id, row } = await opened('STITCH');
    const { answerIndex } = row.answer as { answerIndex: number };
    expect(await (await answer(id, { reply: answerIndex })).json()).toMatchObject({ correct: true, xp: 3 });
  });

  it('refuses a typed answer with 409 when AI is not connected, and leaves the card open', async () => {
    await learner();
    const { id } = await opened('STITCH');
    expect((await answer(id, { stitch: typed })).status).toBe(409);
    expect(mark).not.toHaveBeenCalled();
    expect((await prisma.playPrompt.findUniqueOrThrow({ where: { id } })).answeredAt).toBeNull();
  });

  it('marks a typed answer with the shared pass mark and pays like a reply', async () => {
    await learner();
    connected.mockResolvedValue(true);
    const pass = await opened('STITCH');
    mark.mockResolvedValue({ scorePercent: 80, confidence: 0.9, feedback: 'Good.' });
    const hit = (await (await answer(pass.id, { stitch: typed })).json()) as AnswerResult;
    expect(hit).toMatchObject({ correct: true, xp: 3, reveal: { feedback: 'Good.' } });
    expect(mark.mock.calls[0][0].rubric.length).toBeGreaterThanOrEqual(2);

    const fail = await opened('STITCH');
    mark.mockResolvedValue({ scorePercent: 90, confidence: 0.6, feedback: 'Unsure.' });
    expect(await (await answer(fail.id, { stitch: typed })).json()).toMatchObject({ correct: false, xp: 0 });
  });

  it('rejects a forged verdict, a short text and an unavailable marker', async () => {
    await learner();
    connected.mockResolvedValue(true);
    const { id } = await opened('STITCH');
    expect((await answer(id, { stitch: typed, passed: true, feedback: 'x' })).status).toBe(400);
    expect((await answer(id, { stitch: 'too short' })).status).toBe(400);
    expect((await answer(id, { stitch: typed })).status).toBe(503);
    expect((await prisma.playPrompt.findUniqueOrThrow({ where: { id } })).answeredAt).toBeNull();
  });

  it('allows 10 typed tries an hour, then 429', async () => {
    await learner();
    connected.mockResolvedValue(true);
    const { id } = await opened('STITCH');
    for (let i = 0; i < 10; i++) expect((await answer(id, { stitch: typed })).status).toBe(503);
    expect((await answer(id, { stitch: typed })).status).toBe(429);
  });
});
