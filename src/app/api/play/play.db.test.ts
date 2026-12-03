import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { GET as getToday } from './today/route';
import { POST as postStack } from './stack/route';
import { POST as postIssue } from './prompts/route';
import { POST as postPrompt } from './prompts/[id]/route';
import { GET as getProfile, PATCH as patchProfile } from '../profile/route';
import { POST as postStart } from '../assessments/route';
import { PUT as putKnown } from '../skills/known/route';
import { POST as postPlacement } from '../skills/[id]/placement/route';
import { awardPractice } from '@/lib/play/xp';
import { CARDS, type CardDef } from '@/lib/play/cards';
import { playDayStart } from '@/lib/play/rules';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import type {
  AnswerResult,
  JsonValue,
  OpenedPrompt,
  PlayKind,
  PlayToday,
  StackDTO,
} from '@/lib/play/types';
import type { PlacementStart } from '@/lib/skills/types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const today = async () =>
  (await getToday(getRequest('/api/play/today'), NO_PARAMS)).json() as Promise<PlayToday>;
const deal = () => postStack(jsonRequest('/api/play/stack', {}), NO_PARAMS);
const issue = (body: unknown) => postIssue(jsonRequest('/api/play/prompts', body), NO_PARAMS);
const act = (id: string, body: unknown) =>
  postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));
const open = async (id: string) =>
  (await act(id, { action: 'open' })).json() as Promise<OpenedPrompt>;
const answer = (id: string, response: unknown) => act(id, { action: 'answer', response });
const patch = (body: unknown) =>
  patchProfile(
    new Request('http://localhost/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    NO_PARAMS
  );

/** `n` multiple-choice questions on a node; option 1 of the bank order is right. */
async function bank(skillId: string, n: number, practice = false, tag = 'q') {
  await prisma.question.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      key: `${skillId}-${tag}${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `${tag} ${i}`,
      options: ['a', 'b', 'c', 'd'],
      answerIndex: 1,
      explanation: 'SECRET-EXPLANATION',
      practice,
    })),
  });
  return prisma.question.findMany({ where: { skillId, key: { startsWith: `${skillId}-${tag}` } } });
}

const pass = (userId: string, skillId: string, completedAt = new Date()) =>
  prisma.userSkillProgress.create({ data: { userId, skillId, status: 'COMPLETED', completedAt } });

/** The shuffled index of the right option, read from the stored key. */
async function rightChoice(promptId: string): Promise<number> {
  const p = await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } });
  return (p.answer as { index: number }).index;
}

async function learner() {
  const user = await createUser();
  signInAs(user);
  return { user, ...(await createSkillTree()) };
}

async function issued(body: unknown): Promise<string> {
  const res = await issue(body);
  expect(res.status).toBe(200);
  return ((await res.json()) as { promptId: string }).promptId;
}

// Noon IST of today, frozen: no test can straddle the play day's midnight.
beforeEach(() => {
  const noon = playDayStart(new Date()).getTime() + 12 * HOUR;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(noon);
});
afterEach(() => vi.useRealTimers());

/** A stand-in authored kind: six items, the right pick is "yes". */
function authored(kind: string, windowMs: number | null): CardDef<{ pick: string }> {
  return {
    xp: 3,
    response: z.object({ pick: z.string() }),
    candidates: async () =>
      Array.from({ length: 6 }, (_, i) => ({ ref: `${kind}:${i}`, skillId: null })),
    build: async (items) =>
      items.map((i) => ({ payload: { item: i.ref }, answer: { right: 'yes' }, windowMs })),
    grade: (answer, r) => ({
      correct: r.pick === (answer as { right: string }).right,
      reveal: answer as JsonValue,
    }),
  };
}

/** Register stand-in authored kinds for one test. */
async function withKinds(kinds: Partial<Record<PlayKind, CardDef>>, run: () => Promise<void>) {
  const before = { ...CARDS };
  Object.assign(CARDS, kinds);
  try {
    await run();
  } finally {
    for (const kind of Object.keys(kinds) as PlayKind[]) {
      if (before[kind]) CARDS[kind] = before[kind];
      else delete CARDS[kind];
    }
  }
}

describe('play routes', () => {
  it('require a session', async () => {
    signOut();
    expect((await getToday(getRequest('/api/play/today'), NO_PARAMS)).status).toBe(401);
    expect((await deal()).status).toBe(401);
    expect((await issue({ kind: 'QUIZ' })).status).toBe(401);
    expect((await act('x', { action: 'open' })).status).toBe(401);
  });

  it('reject an unknown kind and a bad action, and have nothing for a locked path', async () => {
    await learner();
    expect((await issue({ kind: 'NOPE' })).status).toBe(400);
    expect((await issue({ kind: 'PARSONS' })).status).toBe(409);
    expect((await act('x', { action: 'peek' })).status).toBe(400);
  });

  it('work for a new learner with nothing passed and no practice pool', async () => {
    await learner();
    expect(await today()).toMatchObject({
      calm: false,
      practiceXp: { earned: 0, cap: 150 },
      stack: null,
      echoesDue: 0,
    });
    const stack = (await (await deal()).json()) as StackDTO;
    expect(stack).toMatchObject({ id: null, cards: [] });
    expect(await prisma.stackDeal.count()).toBe(0);
    expect((await issue({ kind: 'QUIZ' })).status).toBe(409);
    expect((await issue({ kind: 'ECHO' })).status).toBe(409);
  });

  it('deals the Stack as soon as there is something to deal', async () => {
    const { first } = await learner();
    expect(((await (await deal()).json()) as StackDTO).cards).toEqual([]);
    await bank(first.id, 2, true);
    const stack = (await (await deal()).json()) as StackDTO;
    expect(stack.id).not.toBeNull();
    expect(stack.cards).toHaveLength(2);
  });

  it('rate-limit free play to 30 cards in 10 minutes', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 1);
    for (let i = 0; i < 30; i++) expect((await issue({ kind: 'QUIZ' })).status).toBe(200);
    expect((await issue({ kind: 'QUIZ' })).status).toBe(429);
  });
});

describe('the Stack', () => {
  it('is dealt once a day, also under two concurrent calls, and reading today never deals it', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 15);
    expect((await today()).stack).toBeNull();
    expect(await prisma.stackDeal.count()).toBe(0);

    const [a, b] = await Promise.all([deal(), deal()]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const one = (await a.json()) as StackDTO;
    const two = (await b.json()) as StackDTO;
    expect(two.id).toBe(one.id);
    expect(await prisma.stackDeal.count()).toBe(1);
    expect(await prisma.playPrompt.count()).toBe(12);
    expect(one.cards.map((c) => c.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(one.cards.every((c) => c.state === 'new')).toBe(true);
    const refs = (await prisma.playPrompt.findMany({ select: { ref: true } })).map((r) => r.ref);
    expect(new Set(refs).size).toBe(12);
    expect(((await (await deal()).json()) as StackDTO).id).toBe(one.id);
    expect((await today()).stack).toEqual({ total: 12, answered: 0, finished: false });
  });

  it('never deals a test question from a node the learner has not passed', async () => {
    const { first } = await learner();
    await bank(first.id, 8);
    const practice = await bank(first.id, 2, true, 'p');
    const stack = (await (await deal()).json()) as StackDTO;
    expect(stack.cards).toHaveLength(2);
    const refs = await prisma.playPrompt.findMany({ select: { ref: true } });
    expect(refs.map((r) => r.ref).sort()).toEqual(practice.map((q) => q.id).sort());
    const id = await issued({ kind: 'QUIZ', skill: first.id });
    const p = await prisma.playPrompt.findUniqueOrThrow({ where: { id } });
    expect(practice.map((q) => q.id)).toContain(p.ref);
  });

  it('counts the combo, breaks it on a late answer that still pays, and recaps when finished', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 3);
    const stack = (await (await deal()).json()) as StackDTO;
    const [c1, c2, c3] = stack.cards.map((c) => c.promptId);

    await open(c1);
    const r1 = (await (await answer(c1, { choice: await rightChoice(c1) })).json()) as AnswerResult;
    expect(r1).toMatchObject({
      correct: true,
      late: false,
      xp: 2,
      combo: 1,
      deal: { answered: 1, total: 3, finished: false },
    });

    await open(c2);
    await prisma.playPrompt.update({
      where: { id: c2 },
      data: { issuedAt: new Date(Date.now() - 34_000) },
    });
    const r2 = (await (await answer(c2, { choice: await rightChoice(c2) })).json()) as AnswerResult;
    expect(r2).toMatchObject({ correct: true, late: true, xp: 2, combo: 0 });
    expect(r2.reveal).toMatchObject({ explanation: 'SECRET-EXPLANATION' });

    await open(c3);
    const wrong = ((await rightChoice(c3)) + 1) % 4;
    const r3 = (await (await answer(c3, { choice: wrong })).json()) as AnswerResult;
    expect(r3).toMatchObject({ correct: false, xp: 0, combo: 0 });
    expect(r3.deal).toEqual({
      answered: 3,
      total: 3,
      finished: true,
      recap: { correct: 2, total: 3, bestCombo: 1, weakSpot: first.name },
    });
    expect((await prisma.stackDeal.findFirstOrThrow()).finishedAt).not.toBeNull();
    const again = (await (await deal()).json()) as StackDTO;
    expect(again.recap).toMatchObject({ correct: 2, total: 3 });
    expect(again.cards.map((c) => c.state)).toEqual(['answered', 'answered', 'answered']);
    expect((await today()).practiceXp.earned).toBe(4);
  });
});

describe('a prompt', () => {
  it('shows no answer, opens once, and refuses an answer before it is opened', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 1);
    const id = await issued({ kind: 'QUIZ' });
    expect((await answer(id, { choice: 0 })).status).toBe(409);

    const first1 = await open(id);
    expect(Object.keys(first1.payload as object).sort()).toEqual(['options', 'prompt', 'skill']);
    expect(JSON.stringify(first1)).not.toContain('SECRET');
    expect(first1).toMatchObject({ kind: 'QUIZ', windowMs: 30_000, calm: false });
    vi.setSystemTime(Date.now() + 5_000);
    const second = await open(id);
    expect(second.issuedAt).toBe(first1.issuedAt);
    expect(second.windowMs).toBe(30_000);
  });

  it('is answered once, by its owner only', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 1);
    const id = await issued({ kind: 'QUIZ' });

    const stranger = await createUser();
    signInAs(stranger);
    expect((await act(id, { action: 'open' })).status).toBe(404);
    expect((await answer(id, { choice: 0 })).status).toBe(404);

    signInAs(user);
    await open(id);
    expect((await answer(id, { choice: 'b' })).status).toBe(400);
    const right = await rightChoice(id);
    const [a, b] = await Promise.all([
      answer(id, { choice: right }),
      answer(id, { choice: (right + 1) % 4 }),
    ]);
    const results = [(await a.json()) as AnswerResult, (await b.json()) as AnswerResult];
    // Whichever landed first decides; the other gets the same stored result.
    expect(results[0]).toEqual(results[1]);
    expect(await prisma.activityLog.count({ where: { userId: user.id } })).toBe(1);
    const xp = (await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } })).xp;
    expect(xp).toBe(results[0].xp);
  });

  it('pays an item once a play day', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 1);
    const xps: number[] = [];
    for (let i = 0; i < 2; i++) {
      const id = await issued({ kind: 'QUIZ' });
      await open(id);
      xps.push(
        ((await (await answer(id, { choice: await rightChoice(id) })).json()) as AnswerResult).xp
      );
    }
    expect(xps).toEqual([2, 0]);
    // The unpaid answer still counts as activity.
    expect(
      await prisma.activityLog.count({ where: { userId: user.id, action: 'play.quiz' } })
    ).toBe(2);
  });

  it('triples the window in calm mode, fixed when the card opens', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 1);
    const id = await issued({ kind: 'QUIZ' });
    expect((await patch({ calmMode: true })).status).toBe(200);
    expect((await (await getProfile(getRequest('/api/profile'), NO_PARAMS)).json()).calmMode).toBe(
      true
    );
    expect((await today()).calm).toBe(true);
    expect(await open(id)).toMatchObject({ windowMs: 90_000, calm: true });
    await patch({ calmMode: false });
    expect(await open(id)).toMatchObject({ windowMs: 90_000, calm: true });
    expect((await (await patch({ calmMode: false })).json()).calmMode).toBe(false);
  });
});

describe('practice XP', () => {
  it('clamps at 150 a play day: at 149 a 3 XP card pays 1, then nothing', async () => {
    const user = await createUser();
    await prisma.userProfile.create({ data: { userId: user.id } });
    await prisma.activityLog.create({
      data: { userId: user.id, action: 'play.quiz', xpEarned: 149 },
    });
    // Earned outside play: not counted against the cap.
    await prisma.activityLog.create({
      data: { userId: user.id, action: 'skill.pass', xpEarned: 100 },
    });
    const pay = () =>
      prisma.$transaction((tx) => awardPractice(tx, user.id, { action: 'play.echo', xp: 3 }));
    expect(await pay()).toEqual({ paid: 1, earned: 150, cap: 150 });
    expect(await pay()).toEqual({ paid: 0, earned: 150, cap: 150 });
    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(1);
    expect(profile.dayStreak).toBe(1);
    await expect(
      prisma.$transaction((tx) => awardPractice(tx, user.id, { action: 'lesson.done', xp: 3 }))
    ).rejects.toThrow();
  });
});

describe('the Stack mix', () => {
  it('alternates QUIZ with authored kinds in turn, puts Wait-for-it at 11, untimed', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 15);
    await withKinds(
      {
        PREDICT: authored('predict', 20_000),
        BUG_HUNT: authored('bug', 20_000),
        WAIT_FOR_IT: authored('wait', null),
      },
      async () => {
        const stack = (await (await deal()).json()) as StackDTO;
        const short: Record<string, string> = {
          QUIZ: 'Q',
          PREDICT: 'P',
          BUG_HUNT: 'B',
          WAIT_FOR_IT: 'W',
        };
        expect(stack.cards.map((c) => short[c.kind]).join('')).toBe('QPQBQPQBQPWQ');

        const wait = stack.cards[10].promptId;
        expect((await open(wait)).windowMs).toBeNull();
        vi.setSystemTime(Date.now() + HOUR);
        const res = (await (await answer(wait, { pick: 'yes' })).json()) as AnswerResult;
        expect(res).toMatchObject({ correct: true, late: false, xp: 3 });
      }
    );
  });
});

describe('echo', () => {
  it('a question pays once a day across kinds: an echo, then the same question as a quiz', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id, new Date(Date.now() - 2 * DAY));
    await bank(first.id, 1);
    const echo = await issued({ kind: 'ECHO' });
    await open(echo);
    const r1 = (await (
      await answer(echo, { choice: await rightChoice(echo), confidence: 'sure' })
    ).json()) as AnswerResult;
    expect(r1.xp).toBe(3);
    const quiz = await issued({ kind: 'QUIZ' });
    await open(quiz);
    const r2 = (await (
      await answer(quiz, { choice: await rightChoice(quiz) })
    ).json()) as AnswerResult;
    expect(r2).toMatchObject({ correct: true, xp: 0 });
  });

  it('backfills old passes three due now, the rest a day apart, with no lapse', async () => {
    const { user, tree, first, second, third } = await learner();
    const fourth = await prisma.skillNode.create({
      data: {
        slug: 'fourth',
        name: 'Node fourth',
        description: 'x',
        estimatedHours: 1,
        difficulty: 'BEGINNER',
        treeId: tree.id,
      },
    });
    for (const [i, node] of [first, second, third, fourth].entries()) {
      await pass(user.id, node.id, new Date(Date.now() - (40 - i) * DAY));
    }
    await today();
    const rows = await prisma.nodeMemory.findMany({ where: { userId: user.id } });
    expect(rows.every((r) => r.lapses === 0)).toBe(true);
    const byNode = new Map(rows.map((r) => [r.skillId, r.dueAt.getTime() - Date.now()]));
    expect([first, second, third, fourth].map((n) => byNode.get(n.id))).toEqual([0, 0, 0, DAY]);
  });

  it('counts the lapse of an echo answered more than 48 hours late with no read in between', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 2);
    await today();
    await prisma.nodeMemory.updateMany({ data: { box: 1, dueAt: new Date(Date.now() - HOUR) } });
    const id = await issued({ kind: 'ECHO' });
    await open(id);
    // Overdue by more than 48 hours, and nothing read it since.
    await prisma.nodeMemory.updateMany({ data: { dueAt: new Date(Date.now() - 50 * HOUR) } });
    await answer(id, { choice: ((await rightChoice(id)) + 1) % 4, confidence: 'think' });
    const mem = await prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id } });
    expect(mem).toMatchObject({ box: 0, lapses: 1 });
  });

  it('backfills a passed node, promotes on a recall, and cannot be issued early', async () => {
    const { user, first } = await learner();
    const passedAt = new Date(Date.now() - 2 * DAY);
    await pass(user.id, first.id, passedAt);
    await bank(first.id, 2);
    expect((await today()).echoesDue).toBe(1);
    const mem = await prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id } });
    expect(mem).toMatchObject({ box: 0, lapses: 0 });
    // The first echo of an old pass is due now, not back-dated.
    expect(mem.dueAt.getTime()).toBe(Date.now());

    const id = await issued({ kind: 'ECHO' });
    await open(id);
    const before = Date.now();
    const res = (await (
      await answer(id, { choice: await rightChoice(id), confidence: 'think' })
    ).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 3 });
    const after = await prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id } });
    expect(after.box).toBe(1);
    expect(after.lastRecalledAt).not.toBeNull();
    expect(after.dueAt.getTime()).toBeGreaterThanOrEqual(before + 3 * DAY);
    expect(after.dueAt.getTime()).toBeLessThan(before + 3 * DAY + 60_000);

    expect((await issue({ kind: 'ECHO' })).status).toBe(409);
    expect((await today()).echoesDue).toBe(0);
  });

  it('is not due on the day of the pass', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 2);
    expect((await issue({ kind: 'ECHO' })).status).toBe(409);
    expect((await issue({ kind: 'ECHO', skill: first.id })).status).toBe(409);
  });

  it('sends a confident miss back to box 0 for 12 hours', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id, new Date(Date.now() - 10 * DAY));
    await bank(first.id, 2);
    await today();
    await prisma.nodeMemory.updateMany({
      data: { box: 2, lapses: 0, dueAt: new Date(Date.now() - HOUR) },
    });
    const id = await issued({ kind: 'ECHO' });
    await open(id);
    const before = Date.now();
    const wrong = ((await rightChoice(id)) + 1) % 4;
    await answer(id, { choice: wrong, confidence: 'sure' });
    const mem = await prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id } });
    expect(mem).toMatchObject({ box: 0, lapses: 1 });
    expect(mem.dueAt.getTime()).toBeGreaterThanOrEqual(before + 12 * HOUR);
    expect(mem.dueAt.getTime()).toBeLessThan(before + 12 * HOUR + 60_000);
  });

  it('counts one lapse for an echo left 48 hours past due, once, and keeps it due', async () => {
    const { user, first } = await learner();
    await pass(user.id, first.id);
    await bank(first.id, 2);
    await today();
    const dueAt = new Date(Date.now() - 50 * HOUR);
    await prisma.nodeMemory.updateMany({ data: { dueAt } });
    await today();
    expect((await today()).echoesDue).toBe(1);
    const mem = await prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id } });
    expect(mem.lapses).toBe(1);
    expect(mem.lapseCountedFor?.getTime()).toBe(dueAt.getTime());
    expect(mem.dueAt.getTime()).toBe(dueAt.getTime());
  });
});

describe('tests stay unseen', () => {
  it('a skill test and a placement check never draw a practice question', async () => {
    const { user, first } = await learner();
    const practice = new Set((await bank(first.id, 30, true, 'p')).map((q) => q.id));
    await bank(first.id, 5);
    await prisma.question.createMany({
      data: [
        ...Array.from({ length: 4 }, (_, i) => ({
          key: `r${i}`,
          skillId: first.id,
          kind: 'RAPID_FIRE' as const,
          prompt: `r${i}`,
          options: ['a', 'b'],
          answerIndex: 0,
        })),
        {
          key: 'w0',
          skillId: first.id,
          kind: 'REASONING' as const,
          prompt: 'w',
          options: [],
          rubric: ['x'],
        },
      ],
    });
    expect(
      (await postStart(jsonRequest('/api/assessments', { skill: first.id }), NO_PARAMS)).status
    ).toBe(200);
    const drawn = (await prisma.attemptSection.findMany()).flatMap((s) => s.questionIds);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.some((id) => practice.has(id))).toBe(false);

    const known = new Request('http://localhost/api/skills/known', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skills: [{ nodeId: first.id, level: 'advanced' }] }),
    });
    expect((await putKnown(known, NO_PARAMS)).status).toBe(200);
    const res = await postPlacement(
      jsonRequest(`/api/skills/${first.id}/placement`, { action: 'start' }),
      ctx(first.id)
    );
    expect(res.status).toBe(200);
    const started = (await res.json()) as PlacementStart;
    expect(started.questions.some((q) => practice.has(q.id))).toBe(false);
    expect(user.id).toBeTruthy();
  });
});
