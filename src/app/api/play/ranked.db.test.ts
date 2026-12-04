import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET as getRanked, POST as postRanked } from './ranked/route';
import { POST as postIssue } from './prompts/route';
import { POST as postPrompt } from './prompts/[id]/route';
import { pairOf } from '@/lib/friends/service';
import { playDay } from '@/lib/play/rules';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import type { AnswerResult } from '@/lib/play/types';
import type { RankedState } from '@/lib/play/ranked';

// Monday 2026-12-07, noon IST. The IST week starts at 2026-12-06T18:30:00Z.
const MONDAY = new Date('2026-12-07T06:30:00Z');
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const read = () => getRanked(getRequest('/api/play/ranked'), NO_PARAMS);
const start = (body: unknown) => postRanked(jsonRequest('/api/play/ranked', body), NO_PARAMS);
const state = async (res: Response) => (await res.json()) as RankedState;
const act = (id: string, body: unknown) =>
  postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(MONDAY);
});
afterEach(() => vi.useRealTimers());

async function bank(skillId: string, n: number, practice: boolean, tag: string) {
  await prisma.question.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      key: `${skillId}-${tag}${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `${tag} ${i}`,
      options: ['a', 'b', 'c', 'd'],
      answerIndex: 1,
      practice,
    })),
  });
}

/** A learner who started the first node, which has `practiceN` practice and 20 test questions. */
async function learner(practiceN = 12) {
  const user = await createUser();
  signInAs(user);
  const tree = await createSkillTree();
  await prisma.userSkillProgress.create({
    data: { userId: user.id, skillId: tree.first.id, status: 'IN_PROGRESS' },
  });
  await bank(tree.first.id, practiceN, true, 'p');
  await bank(tree.first.id, 20, false, 't');
  await bank(tree.second.id, 20, true, 'locked'); // a node never started
  return { user, ...tree };
}

/** Answer a ranked prompt, right or wrong, by reading the stored key. */
async function answerRanked(id: string, right: boolean): Promise<AnswerResult> {
  expect((await act(id, { action: 'open' })).status).toBe(200);
  const key = (await prisma.playPrompt.findUniqueOrThrow({ where: { id } })).answer as { index: number };
  const res = await act(id, { action: 'answer', response: { choice: right ? key.index : (key.index + 1) % 4 } });
  expect(res.status).toBe(200);
  return (await res.json()) as AnswerResult;
}

describe('Ranked Set API', () => {
  it('needs a session and a whole-number prediction from 0 to 100', async () => {
    signOut();
    expect((await read()).status).toBe(401);
    expect((await start({ predicted: 50 })).status).toBe(401);
    await learner();
    for (const bad of [{ predicted: -1 }, { predicted: 101 }, { predicted: 5.5 }, { predicted: '50' }, {}, { predicted: 50, rating: 9 }]) {
      expect((await start(bad)).status).toBe(400);
    }
    expect(await prisma.rankedEntry.count()).toBe(0);
  });

  it('refuses a learner with fewer than ten practice questions', async () => {
    await learner(9);
    const res = await start({ predicted: 50 });
    expect(res.status).toBe(409);
    expect(await prisma.rankedEntry.count()).toBe(0);
  });

  it('says before the start whether ten eligible questions exist', async () => {
    await learner(9);
    expect((await state(await read())).canStart).toBe(false);
    signOut();
    await learner(10);
    expect((await state(await read())).canStart).toBe(true);
    expect((await state(await start({ predicted: 50 }))).canStart).toBe(true);
  });

  it('starts ten distinct practice questions from the learner own skills, and the same set again', async () => {
    const { user, first } = await learner();
    expect((await state(await read())).state).toBe('open');
    const s = await state(await start({ predicted: 60 }));
    expect(s).toMatchObject({ week: '2026-12-07', state: 'in_progress', predicted: 60, answered: 0, score: null, rating: 1000, tier: 'Silver' });
    expect(s.promptIds).toHaveLength(10);
    const prompts = await prisma.playPrompt.findMany({ where: { id: { in: s.promptIds } } });
    expect(new Set(prompts.map((p) => p.ref)).size).toBe(10);
    const questions = await prisma.question.findMany({ where: { id: { in: prompts.map((p) => p.ref) } } });
    expect(questions.every((q) => q.practice && q.skillId === first.id)).toBe(true);
    const entry = await prisma.rankedEntry.findFirstOrThrow({ where: { userId: user.id } });
    expect(prompts.every((p) => p.kind === 'QUIZ' && (p.answer as { ranked?: string }).ranked === entry.id)).toBe(true);

    const again = await state(await start({ predicted: 10 }));
    expect(again.promptIds).toEqual(s.promptIds);
    expect(again.predicted).toBe(60);
    expect(await prisma.rankedEntry.count()).toBe(1);
    expect(await prisma.playPrompt.count()).toBe(10);
  });

  it('makes one entry from two simultaneous starts', async () => {
    await learner();
    const [a, b] = await Promise.all([start({ predicted: 50 }), start({ predicted: 50 })]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(await prisma.rankedEntry.count()).toBe(1);
    expect(await prisma.playPrompt.count()).toBe(10);
  });

  it('finishes on the tenth answer and pays nothing, touching no cap, combo or echo', async () => {
    const { user } = await learner();
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: (await prisma.skillNode.findFirstOrThrow({ where: { slug: 'second' } })).id, status: 'COMPLETED', completedAt: MONDAY },
    });
    // One free-play right answer first: combo 1.
    const free = (await (await postIssue(jsonRequest('/api/play/prompts', { kind: 'QUIZ' }), NO_PARAMS)).json()) as { promptId: string };
    const first = await answerRanked(free.promptId, true);
    expect(first.combo).toBe(1);
    const logs = await prisma.activityLog.count({ where: { userId: user.id } });
    const memories = await prisma.nodeMemory.count();

    const s = await state(await start({ predicted: 70 }));
    const results: AnswerResult[] = [];
    for (const [i, id] of s.promptIds.entries()) {
      results.push(await answerRanked(id, i < 7));
      if (i < 9) expect((await state(await read())).answered).toBe(i + 1);
    }
    expect(results.every((r) => r.xp === 0 && r.practiceXp.earned === first.practiceXp.earned)).toBe(true);
    expect(await prisma.activityLog.count({ where: { userId: user.id } })).toBe(logs);
    expect(await prisma.nodeMemory.count()).toBe(memories);

    const done = await state(await read());
    // By hand: every question is beginner (900), so expected = 1 / (1 + 10^(-0.25)) = 0.64006 each.
    // Surprise = 7 right - 10 * 0.64006 = 0.5994; times 16 is 9.59, which rounds to 10.
    const expected = 1010;
    expect(done).toMatchObject({ state: 'done', score: 70, calledIt: true, rating: expected, ratingChange: expected - 1000, title: true, promptIds: [] });
    // A repeat of an answered card changes nothing.
    expect((await act(s.promptIds[0], { action: 'answer', response: { choice: 0 } })).status).toBe(200);
    expect((await state(await read())).score).toBe(70);

    // The next free-play answer carries on from combo 1, not from the ranked answers.
    const next = (await (await postIssue(jsonRequest('/api/play/prompts', { kind: 'QUIZ' }), NO_PARAMS)).json()) as { promptId: string };
    expect(next.promptId).not.toBe(free.promptId);
    expect((await answerRanked(next.promptId, true)).combo).toBe(2);
  });

  it('cannot be issued or retried through the generic route', async () => {
    await learner();
    const s = await state(await start({ predicted: 50 }));
    const res = await postIssue(jsonRequest('/api/play/prompts', { kind: 'QUIZ', ranked: true }), NO_PARAMS);
    const { promptId } = (await res.json()) as { promptId: string };
    expect(s.promptIds).not.toContain(promptId);
    expect((await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } })).answer).not.toHaveProperty('ranked');
    const retry = await postIssue(jsonRequest('/api/play/prompts', { kind: 'PARSONS', retryOf: s.promptIds[0] }), NO_PARAMS);
    expect(retry.status).toBe(409);
  });

  it('is private to its learner', async () => {
    await learner();
    const s = await state(await start({ predicted: 50 }));
    signInAs(await createUser());
    expect((await act(s.promptIds[0], { action: 'open' })).status).toBe(404);
    expect((await act(s.promptIds[0], { action: 'answer', response: { choice: 0 } })).status).toBe(404);
  });

  it('closes a set left over from last week once, unanswered counting wrong', async () => {
    const { user } = await learner();
    vi.setSystemTime(new Date('2026-12-02T06:30:00Z')); // the week of 2026-11-30
    const s = await state(await start({ predicted: 50 }));
    expect(s.week).toBe('2026-11-30');
    for (const [i, id] of s.promptIds.slice(0, 4).entries()) await answerRanked(id, i < 3);

    vi.setSystemTime(new Date('2026-12-06T18:29:59Z')); // the last second of that week
    expect((await state(await read())).state).toBe('in_progress');
    expect((await prisma.rankedEntry.findFirstOrThrow({ where: { userId: user.id } })).finishedAt).toBeNull();

    vi.setSystemTime(new Date('2026-12-06T18:30:00Z')); // first instant of the week of 2026-12-07
    const [a, b] = await Promise.all([read(), read()]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect((await state(a)).state).toBe('open');
    const closed = await prisma.rankedEntry.findFirstOrThrow({ where: { userId: user.id } });
    expect(closed.score).toBe(30);
    // By hand: 3 right - 10 * 0.64006 = -3.4006; times 16 is -54.4, which rounds to -54.
    expect(closed.ratingAfter).toBe(946);
    await read();
    expect((await prisma.rankedEntry.findFirstOrThrow({ where: { userId: user.id } })).finishedAt).toEqual(closed.finishedAt);

    const late = await act(s.promptIds[5], { action: 'open' });
    expect(late.status).toBe(200);
    expect((await act(s.promptIds[5], { action: 'answer', response: { choice: 0 } })).status).toBe(409);
    expect(await prisma.rankedEntry.count()).toBe(1);
  });

  it('starts the first set of a new season from a soft reset', async () => {
    const { user } = await learner();
    await prisma.rankedEntry.create({
      data: {
        userId: user.id,
        week: new Date('2026-11-23'),
        predicted: 50,
        promptIds: [],
        ratingBefore: 1200,
        score: 80,
        ratingAfter: 1300,
        startedAt: new Date('2026-11-24T06:30:00Z'),
        finishedAt: new Date('2026-11-24T07:00:00Z'),
      },
    });
    const s = await state(await start({ predicted: 50 }));
    expect(s.rating).toBe(1150);
    expect((await prisma.rankedEntry.findFirstOrThrow({ where: { userId: user.id, week: new Date('2026-12-07') } })).ratingBefore).toBe(1150);
  });

  it('shows friends a tier and nothing else', async () => {
    const { user } = await learner();
    const done = (userId: string, finishedAt: Date, after = 1200) =>
      prisma.rankedEntry.create({
        data: { userId, week: new Date('2026-11-30'), predicted: 50, promptIds: [], ratingBefore: 1000, score: 50, ratingAfter: after, startedAt: finishedAt, finishedAt },
      });
    const friend = await createUser();
    const pending = await createUser();
    const stranger = await createUser();
    const lastSeason = await createUser();
    const noSet = await createUser();
    const recent = new Date('2026-12-03T06:30:00Z');
    await prisma.friendship.create({ data: { ...pairOf(user.id, friend.id), requesterId: user.id, status: 'ACCEPTED' } });
    await prisma.friendship.create({ data: { ...pairOf(user.id, pending.id), requesterId: user.id } });
    await prisma.friendship.create({ data: { ...pairOf(user.id, lastSeason.id), requesterId: user.id, status: 'ACCEPTED' } });
    await prisma.friendship.create({ data: { ...pairOf(user.id, noSet.id), requesterId: user.id, status: 'ACCEPTED' } });
    await done(friend.id, recent);
    await done(pending.id, recent);
    await done(stranger.id, recent);
    await done(lastSeason.id, new Date('2026-11-20T06:30:00Z'));

    const s = await state(await read());
    expect(s.friends).toHaveLength(1);
    expect(Object.keys(s.friends[0]).sort()).toEqual(['avatar', 'id', 'name', 'tier']);
    expect(s.friends[0]).toMatchObject({ id: friend.id, tier: 'Gold' });
  });
});

/** An ordinary QUIZ prompt for a question, stored the way the deal does, with the right pick at index 1. */
const ordinary = (userId: string, ref: string, extra: object = {}) =>
  prisma.playPrompt.create({
    data: {
      userId, kind: 'QUIZ', ref, variant: 0, day: playDay(MONDAY), payload: {},
      answer: { index: 1, explanation: null }, issuedAt: MONDAY, ...extra,
    },
  });
const choose = async (id: string) =>
  (await (await act(id, { action: 'answer', response: { choice: 1 } })).json()) as AnswerResult;

describe('Ranked Set beside ordinary cards', () => {
  it('leaves an ordinary card for the same question its normal XP', async () => {
    const { user } = await learner();
    const s = await state(await start({ predicted: 50 }));
    await answerRanked(s.promptIds[0], true);
    const { ref } = await prisma.playPrompt.findUniqueOrThrow({ where: { id: s.promptIds[0] } });
    const card = await ordinary(user.id, ref);
    expect((await choose(card.id)).xp).toBe(2);
  });

  it('keeps a long combo whole through ten ranked answers', async () => {
    const { user } = await learner();
    // 95 ordinary right answers, a minute apart, before the set.
    await prisma.playPrompt.createMany({
      data: Array.from({ length: 95 }, (_, i) => ({
        userId: user.id, kind: 'QUIZ' as const, ref: `seed${i}`, variant: 0, day: playDay(MONDAY), payload: {},
        answer: { index: 1, explanation: null }, issuedAt: MONDAY, correct: true, late: false,
        answeredAt: new Date(MONDAY.getTime() - (96 - i) * 60_000),
      })),
    });
    const s = await state(await start({ predicted: 50 }));
    for (const [i, id] of s.promptIds.entries()) await answerRanked(id, i % 2 === 0);
    // The lookback is 100 rows: ten ranked rows must not push ordinary ones out of it.
    expect((await choose((await ordinary(user.id, 'next')).id)).combo).toBe(96);
  });

  it('rates the set from the difficulty stored at the draw', async () => {
    const { first } = await learner();
    const s = await state(await start({ predicted: 50 }));
    await prisma.skillNode.update({ where: { id: first.id }, data: { difficulty: 'ADVANCED' } });
    for (const [i, id] of s.promptIds.entries()) await answerRanked(id, i < 7);
    expect((await state(await read())).rating).toBe(1010); // still worked out against beginner (900)
  });
});
