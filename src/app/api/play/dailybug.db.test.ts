import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { prisma } from '@/lib/prisma';
import { GET as getBug } from './dailybug/route';
import { GET as getBoard } from './speedboard/route';
import { POST as postIssue } from './prompts/route';
import { POST as postStack } from './stack/route';
import { GET as getPost } from '../huddle/posts/[id]/route';
import { POST as postPrompt } from './prompts/[id]/route';
import { pairOf } from '@/lib/friends/service';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { bugHuntCard } from '@/lib/play/cards-code';
import { todaysBugRef } from '@/lib/play/bugday';
import { answerPrompt } from '@/lib/play/service';
import { siteUrl } from '@/lib/site-url';
import type { DailyBugDTO } from '@/lib/play/dailybug';
import type { SpeedRow } from '@/lib/play/speedboard';
import type { AnswerResult } from '@/lib/play/types';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const act = (id: string, body: unknown) => postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));
const issue = (body: unknown) => postIssue(jsonRequest('/api/play/prompts', body), NO_PARAMS);
const open = (id: string) => act(id, { action: 'open' });
const pick = (id: string, line: number | null) => act(id, { action: 'answer', response: { line } });
const readBug = async () => (await getBug(getRequest('/api/play/dailybug'), NO_PARAMS)).json() as Promise<DailyBugDTO>;
const readBoard = async () =>
  ((await (await getBoard(getRequest('/api/play/speedboard'), NO_PARAMS)).json()) as { rows: SpeedRow[] }).rows;
const bugLineOf = async (promptId: string) =>
  ((await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } })).answer as { bugLine: number }).bugLine;

/** A learner who opened and answered today's bug. */
async function play(userId: string, right: boolean) {
  signInAs((await prisma.user.findUniqueOrThrow({ where: { id: userId } })));
  const bug = await readBug();
  await open(bug.promptId);
  const line = await bugLineOf(bug.promptId);
  const res = await pick(bug.promptId, right ? line : line + 1);
  return { bug, res };
}

const NOON = Date.UTC(2026, 11, 10, 6, 30); // noon IST, 10 December 2026
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
});
afterEach(() => vi.useRealTimers());

describe('the daily bug', () => {
  it('needs a session on both routes', async () => {
    signOut();
    expect((await getBug(getRequest('/api/play/dailybug'), NO_PARAMS)).status).toBe(401);
    expect((await getBoard(getRequest('/api/play/speedboard'), NO_PARAMS)).status).toBe(401);
  });

  it('makes one puzzle and one prompt, also for two reads at once', async () => {
    const user = await createUser();
    signInAs(user);
    const [a, b] = await Promise.all([readBug(), readBug()]);
    expect(a.promptId).toBe(b.promptId);
    expect(a).toMatchObject({ state: 'open', solved: false, xp: 0, share: null, discussion: null });
    expect(await prisma.dailyPuzzle.count({ where: { kind: 'BUG_HUNT' } })).toBe(1);
    expect(await prisma.playPrompt.count({ where: { userId: user.id } })).toBe(1);
    expect((await readBug()).promptId).toBe(a.promptId);
  });

  it('pays 5 once for a right pick and nothing for a second answer', async () => {
    const user = await createUser();
    const { bug, res } = await play(user.id, true);
    const result = (await res.json()) as AnswerResult;
    expect(result).toMatchObject({ correct: true, xp: 5 });
    const again = (await (await pick(bug.promptId, 0)).json()) as AnswerResult;
    expect(again).toMatchObject({ correct: true, xp: 5 });
    const paid = await prisma.activityLog.aggregate({
      where: { userId: user.id, action: 'play.dailybug' },
      _sum: { xpEarned: true },
    });
    expect(paid._sum.xpEarned).toBe(5);
    const done = await readBug();
    expect(done).toMatchObject({ state: 'done', solved: true, xp: 5 });
    expect(done.share).toBe(`North bug #${done.number}: found it\n${siteUrl()}`);
    expect(await prisma.dailyPuzzleAttempt.findFirstOrThrow({ where: { userId: user.id } })).toMatchObject({
      tries: 1,
      solved: true,
      xpAwarded: 5,
    });
  });

  it('ends the attempt on a wrong pick with no XP and a spoiler free share line', async () => {
    const user = await createUser();
    const { res } = await play(user.id, false);
    expect(await res.json()).toMatchObject({ correct: false, xp: 0 });
    const done = await readBug();
    expect(done).toMatchObject({ state: 'done', solved: false, xp: 0 });
    expect(done.share).toBe(`North bug #${done.number}: missed it\n${siteUrl()}`);
  });

  it('pays nothing when the same item is answered in the arcade the same day', async () => {
    const user = await createUser();
    const { bug } = await play(user.id, true);
    const puzzle = await prisma.dailyPuzzle.findFirstOrThrow({ where: { kind: 'BUG_HUNT' } });
    const [card] = await bugHuntCard.build([{ ref: puzzle.ref, variant: 1 }]);
    const arcade = await prisma.playPrompt.create({
      data: {
        userId: user.id,
        kind: 'BUG_HUNT',
        ref: puzzle.ref,
        variant: 1,
        day: puzzle.day,
        payload: card.payload,
        answer: card.answer,
        windowMs: card.windowMs,
      },
    });
    await open(arcade.id);
    const res = (await (await pick(arcade.id, await bugLineOf(bug.promptId))).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 0 });
  });

  it('refuses yesterday’s prompt at IST midnight', async () => {
    const user = await createUser();
    signInAs(user);
    vi.setSystemTime(Date.UTC(2026, 11, 10, 18, 29, 59));
    const bug = await readBug();
    await open(bug.promptId);
    vi.setSystemTime(Date.UTC(2026, 11, 10, 18, 30, 0));
    expect((await pick(bug.promptId, 0)).status).toBe(409);
    expect((await prisma.playPrompt.findUniqueOrThrow({ where: { id: bug.promptId } })).answeredAt).toBeNull();
    expect(await prisma.activityLog.count({ where: { userId: user.id } })).toBe(0);
    expect((await readBug()).promptId).not.toBe(bug.promptId);
    vi.setSystemTime(Date.UTC(2026, 11, 10, 18, 29, 59));
    expect((await pick(bug.promptId, await bugLineOf(bug.promptId))).status).toBe(200);
  });

  it('hides another learner’s prompt', async () => {
    const [a, b] = [await createUser(), await createUser()];
    signInAs(a);
    const bug = await readBug();
    signInAs(b);
    expect((await open(bug.promptId)).status).toBe(404);
    expect((await pick(bug.promptId, 0)).status).toBe(404);
  });

  it('links the discussion only after answering, and only when the community exists', async () => {
    const user = await createUser();
    const admin = await createUser('ADMIN');
    const community = await prisma.community.create({
      data: { slug: 'daily-bug', name: 'Daily Bug', description: 'x' },
    });
    signInAs(user);
    const bug = await readBug();
    expect(bug.discussion).toBeNull();
    await prisma.community.delete({ where: { id: community.id } });
    await play(user.id, false);
    expect((await readBug()).discussion).toBeNull();
    await prisma.community.create({ data: { slug: 'daily-bug', name: 'Daily Bug', description: 'x' } });
    const done = await readBug();
    const post = await prisma.post.findFirstOrThrow();
    expect(done.discussion).toEqual({ href: `/huddle/post/${post.id}` });
    expect(post).toMatchObject({ authorId: admin.id, title: `Daily bug #${done.number}` });
  });

  it('makes one post for two learners who finish at once', async () => {
    const [a, b] = [await createUser(), await createUser()];
    await createUser('ADMIN');
    await prisma.community.create({ data: { slug: 'daily-bug', name: 'Daily Bug', description: 'x' } });
    const ids: [string, string][] = [];
    for (const u of [a, b]) {
      signInAs(u);
      const bug = await readBug();
      await open(bug.promptId);
      ids.push([u.id, bug.promptId]);
    }
    await Promise.all(ids.map(([userId, id]) => answerPrompt(userId, id, { line: 0 })));
    expect(await prisma.post.count()).toBe(1);
  });
});

/** A learner with an open `js-modern` node, so the arcade and the Stack can deal bug hunt cards. */
async function bugLearner() {
  const user = await createUser();
  const tree = await prisma.skillTree.create({
    data: { slug: PRIMARY_TREE_SLUG, name: 'T', description: 'T', category: 'Test', published: true },
  });
  await prisma.skillNode.create({
    data: { slug: 'js-modern', name: 'js', description: 'd', estimatedHours: 1, difficulty: 'BEGINNER', treeId: tree.id },
  });
  signInAs(user);
  return user;
}

describe("the day's bug stays out of the arcade and the Stack", () => {
  it('is never issued as an arcade card or dealt in the Stack on its own day', async () => {
    const user = await bugLearner();
    const ref = todaysBugRef(new Date());
    for (let i = 0; i < 25; i += 1) expect((await issue({ kind: 'BUG_HUNT' })).status).toBe(200);
    await postStack(jsonRequest('/api/play/stack', {}), NO_PARAMS);
    const dealt = await prisma.playPrompt.findMany({ where: { userId: user.id }, select: { ref: true } });
    expect(dealt.length).toBeGreaterThan(25);
    expect(dealt.map((d) => d.ref)).not.toContain(ref);
  });

  it('still pays an ordinary bug hunt card 4', async () => {
    await bugLearner();
    const id = ((await (await issue({ kind: 'BUG_HUNT' })).json()) as { promptId: string }).promptId;
    await open(id);
    const res = (await (await pick(id, await bugLineOf(id))).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 4 });
  });
});

describe('the discussion thread', () => {
  const read = (id: string) => getPost(getRequest(`/api/huddle/posts/${id}`), { params: Promise.resolve({ id }) });

  it('is shut until the learner has answered, and an ordinary post is not affected', async () => {
    const [first, late] = [await createUser(), await createUser()];
    await createUser('ADMIN');
    const community = await prisma.community.create({ data: { slug: 'daily-bug', name: 'Daily Bug', description: 'x' } });
    const ordinary = await prisma.post.create({
      data: { communityId: community.id, authorId: first.id, title: 't', body: 'b' },
    });
    await play(first.id, true); // the first finisher makes the day's post
    const post = await prisma.post.findFirstOrThrow({ where: { id: { startsWith: 'daily-bug-' } } });
    signInAs(late);
    expect((await read(post.id)).status).toBe(403);
    expect((await read(ordinary.id)).status).toBe(200);
    await readBug();
    expect((await read(post.id)).status).toBe(403); // reading the bug is not trying it
    await play(late.id, true);
    expect((await read(post.id)).status).toBe(200);
  });

  it('opens after a wrong pick too', async () => {
    const user = await createUser();
    await createUser('ADMIN');
    await prisma.community.create({ data: { slug: 'daily-bug', name: 'Daily Bug', description: 'x' } });
    await play(user.id, false);
    const post = await prisma.post.findFirstOrThrow();
    expect((await read(post.id)).status).toBe(200);
  });
});

describe('the friend speed board', () => {
  const NOW = Date.UTC(2026, 11, 9, 6, 0); // Wednesday 9 December 2026, IST
  const befriend = (a: string, b: string, status: 'ACCEPTED' | 'PENDING' = 'ACCEPTED') =>
    prisma.friendship.create({ data: { ...pairOf(a, b), requesterId: a, status } });
  let n = 0;
  async function solve(userId: string, day: string, tries: number, seconds: number) {
    const puzzle = await prisma.dailyPuzzle.upsert({
      where: { kind_day: { kind: 'PREDICT', day: new Date(day) } },
      update: {},
      create: { kind: 'PREDICT', day: new Date(day), number: (n += 1), ref: `predict:x${n}` },
    });
    const createdAt = new Date(day);
    await prisma.dailyPuzzleAttempt.create({
      data: {
        puzzleId: puzzle.id,
        userId,
        variant: 0,
        guesses: [],
        tries,
        solved: true,
        createdAt,
        finishedAt: new Date(createdAt.getTime() + seconds * 1000),
      },
    });
  }

  it('lists the viewer and accepted active friends only, ranked, with the IST week', async () => {
    vi.setSystemTime(NOW);
    const [me, fast, slow, pending, stranger, suspended, zero] = await Promise.all(
      Array.from({ length: 7 }, () => createUser())
    );
    await prisma.user.update({ where: { id: suspended.id }, data: { status: 'SUSPENDED' } });
    await befriend(me.id, fast.id);
    await befriend(me.id, slow.id);
    await befriend(me.id, zero.id);
    await befriend(me.id, suspended.id);
    await befriend(me.id, pending.id, 'PENDING');
    await solve(me.id, '2026-12-07', 2, 30);
    await solve(me.id, '2026-12-08', 1, 20);
    await solve(fast.id, '2026-12-07', 1, 10);
    await solve(fast.id, '2026-12-08', 1, 10);
    await solve(slow.id, '2026-12-07', 1, 90);
    await solve(slow.id, '2026-12-08', 1, 90);
    await solve(slow.id, '2026-12-06', 1, 5); // Sunday: last week
    for (const u of [pending, stranger, suspended]) await solve(u.id, '2026-12-08', 1, 1);
    signInAs(me);
    const rows = await readBoard();
    expect(rows.map((r) => r.id)).toEqual([fast.id, slow.id, me.id, zero.id]);
    expect(rows.map((r) => [r.rank, r.solved, r.tries, r.seconds])).toEqual([
      [1, 2, 2, 20],
      [2, 2, 2, 180],
      [3, 2, 3, 50],
      [4, 0, 0, null],
    ]);
    expect(rows.find((r) => r.you)?.id).toBe(me.id);
    expect(JSON.stringify(rows)).not.toContain('@');
  });

  it('hides a calm learner’s time and ranks them by tries', async () => {
    vi.setSystemTime(NOW);
    const [me, calm] = await Promise.all([createUser(), createUser()]);
    await befriend(me.id, calm.id);
    await prisma.userProfile.create({ data: { userId: calm.id, calmMode: true } });
    await solve(me.id, '2026-12-07', 1, 10);
    await solve(calm.id, '2026-12-07', 1, 500);
    signInAs(me);
    const rows = await readBoard();
    expect(rows.find((r) => r.id === me.id)).toMatchObject({ rank: 1, calm: false, seconds: 10 });
    expect(rows.find((r) => r.id === calm.id)).toMatchObject({ rank: 1, calm: true, seconds: null });
  });
});
