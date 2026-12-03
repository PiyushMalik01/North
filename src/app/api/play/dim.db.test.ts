import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET as getToday } from './today/route';
import { POST as postIssue } from './prompts/route';
import { POST as postPrompt } from './prompts/[id]/route';
import { GET as getTrees } from '../skills/trees/route';
import { playDay, playDayStart } from '@/lib/play/rules';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import type { AnswerResult, PlayToday } from '@/lib/play/types';
import type { SkillTreeDTO } from '@/lib/skills/types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const today = async () =>
  (await getToday(getRequest('/api/play/today'), NO_PARAMS)).json() as Promise<PlayToday>;
const issue = (body: unknown) => postIssue(jsonRequest('/api/play/prompts', body), NO_PARAMS);
const act = (id: string, body: unknown) =>
  postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));

/** Noon IST of the next IST Sunday, and of the Monday after it. */
function sundayNoon(): number {
  let day = playDayStart(new Date()).getTime();
  while (playDay(new Date(day + HOUR)).getUTCDay() !== 0) day += DAY;
  return day + 12 * HOUR;
}
const SUNDAY = sundayNoon();
const setClock = (ms: number) => vi.setSystemTime(ms);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setClock(SUNDAY);
});
afterEach(() => vi.useRealTimers());

async function bank(skillId: string, n: number) {
  await prisma.question.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      key: `${skillId}-d${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `d ${i}`,
      options: ['a', 'b', 'c', 'd'],
      answerIndex: 1,
    })),
  });
}

/** A learner who passed `first` long ago, with an echo row in the given state. */
async function setup(memory: { box?: number; lapses?: number; dim?: boolean; run?: number; dueAt?: Date }) {
  const user = await createUser();
  signInAs(user);
  const tree = await createSkillTree();
  const { first } = tree;
  await prisma.userSkillProgress.create({
    data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date(Date.now() - 30 * DAY) },
  });
  await bank(first.id, 4);
  await today(); // creates the echo row
  await prisma.nodeMemory.updateMany({
    where: { userId: user.id },
    data: {
      box: memory.box ?? 2,
      lapses: memory.lapses ?? 0,
      rightInARow: memory.run ?? 0,
      dimmedAt: memory.dim ? new Date(Date.now() - DAY) : null,
      dueAt: memory.dueAt ?? new Date(Date.now() + 5 * DAY),
      lapseCountedFor: null,
    },
  });
  return { user, ...tree };
}

const mem = (userId: string) => prisma.nodeMemory.findFirstOrThrow({ where: { userId } });

/** Issue, open and answer one card with a right or wrong choice. */
async function play(body: Record<string, unknown>, right: boolean) {
  const res = await issue(body);
  expect(res.status).toBe(200);
  const { promptId } = (await res.json()) as { promptId: string };
  await act(promptId, { action: 'open' });
  const p = await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } });
  const key = (p.answer as { index: number }).index;
  const done = await act(promptId, {
    action: 'answer',
    response: { choice: right ? key : (key + 1) % 4, confidence: 'think' },
  });
  return { promptId, ref: p.ref, result: (await done.json()) as AnswerResult };
}

const treeOf = async (id: string) => {
  const res = await getTrees(getRequest('/api/skills/trees'), NO_PARAMS);
  const { trees } = (await res.json()) as { trees: SkillTreeDTO[] };
  return trees.find((t) => t.id === id)!;
};

describe('dimming', () => {
  it('does not dim on a first lapse, and dims on a second lapse in a row', async () => {
    const { user, first } = await setup({ lapses: 0, dueAt: new Date(Date.now() - HOUR) });
    await play({ kind: 'ECHO' }, false);
    expect(await mem(user.id)).toMatchObject({ lapses: 1, dimmedAt: null, rightInARow: 0 });
    await prisma.nodeMemory.updateMany({ data: { dueAt: new Date(Date.now() - HOUR) } });
    await play({ kind: 'ECHO' }, false);
    const after = await mem(user.id);
    expect(after).toMatchObject({ lapses: 2, rightInARow: 0 });
    expect(after.dimmedAt).not.toBeNull();
    const t = await today();
    expect(t.dim).toEqual([
      expect.objectContaining({ skillId: first.id, rightInARow: 0, name: first.name }),
    ]);
  });

  it('a right answer between two lapses prevents dimming', async () => {
    const { user } = await setup({ lapses: 1, dueAt: new Date(Date.now() - HOUR) });
    await play({ kind: 'ECHO' }, true);
    expect(await mem(user.id)).toMatchObject({ rightInARow: 1, dimmedAt: null });
    await prisma.nodeMemory.updateMany({ data: { dueAt: new Date(Date.now() - HOUR) } });
    await play({ kind: 'ECHO' }, false);
    expect(await mem(user.id)).toMatchObject({ lapses: 2, rightInARow: 0, dimmedAt: null });
  });

  it('dims on the overdue-on-read path, counted once', async () => {
    const { user } = await setup({ lapses: 1, dueAt: new Date(Date.now() - 50 * HOUR) });
    await today();
    const after = await mem(user.id);
    expect(after.lapses).toBe(2);
    expect(after.dimmedAt).not.toBeNull();
    await today();
    expect((await mem(user.id)).lapses).toBe(2);
  });

  it('leaves the node done, cleared and its dependants open, and keeps the XP', async () => {
    const { user, tree, first, second } = await setup({ lapses: 1, dueAt: new Date(Date.now() - 50 * HOUR) });
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { xp: 400 },
      create: { userId: user.id, xp: 400 },
    });
    const before = await treeOf(tree.id);
    await today();
    expect((await mem(user.id)).dimmedAt).not.toBeNull();
    const after = await treeOf(tree.id);
    const pick = (t: SkillTreeDTO, id: string) => t.nodes.find((n) => n.id === id)!;
    expect(pick(after, first.id)).toMatchObject({ state: 'done', cleared: true, dimmed: true });
    expect(pick(before, first.id)).toMatchObject({ state: 'done', cleared: true, dimmed: false });
    expect(pick(after, second.id).state).toBe(pick(before, second.id).state);
    expect(pick(after, second.id).state).not.toBe('locked');
    expect(pick(after, second.id).dimmed).toBe(false);
    expect((await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } })).xp).toBe(400);
  });

  it('shows the last recall on the tree for a node', async () => {
    const { user, tree, first } = await setup({ box: 0, dueAt: new Date(Date.now() - HOUR) });
    expect((await treeOf(tree.id)).nodes.find((n) => n.id === first.id)!.lastRecalledAt).toBeNull();
    await play({ kind: 'ECHO' }, true);
    const stamp = (await mem(user.id)).lastRecalledAt!;
    expect((await treeOf(tree.id)).nodes.find((n) => n.id === first.id)!.lastRecalledAt).toBe(
      stamp.toISOString()
    );
  });
});

describe('relight', () => {
  const relight = (skill: string) => ({ kind: 'ECHO', skill, relight: true });

  it('three right answers on a Sunday relight a dim node and pay nothing', async () => {
    const { user, first } = await setup({ dim: true, lapses: 2, box: 1 });
    const before = await mem(user.id);
    const refs = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const { ref, result } = await play(relight(first.id), true);
      refs.add(ref);
      expect(result).toMatchObject({ correct: true, xp: 0 });
      expect((await mem(user.id)).rightInARow).toBe(i === 2 ? 3 : i + 1);
    }
    expect(refs.size).toBe(3); // the pool had four, so no card repeats
    const after = await mem(user.id);
    expect(after.dimmedAt).toBeNull();
    expect(after).toMatchObject({ box: before.box, lapses: before.lapses });
    expect(after.dueAt).toEqual(before.dueAt);
    expect(after.lastRecalledAt).not.toBeNull();
    expect((await today()).dim).toEqual([]);
  });

  it('a wrong answer resets the run, counts no lapse and keeps the schedule', async () => {
    const { user, first } = await setup({ dim: true, lapses: 2, run: 2 });
    const before = await mem(user.id);
    await play(relight(first.id), false);
    const after = await mem(user.id);
    expect(after).toMatchObject({ rightInARow: 0, lapses: 2, box: before.box });
    expect(after.dimmedAt).not.toBeNull();
    expect(after.dueAt).toEqual(before.dueAt);
    expect(after.lastRecalledAt).toEqual(before.lastRecalledAt);
  });

  it('hands back the same card while one is unanswered', async () => {
    const { first } = await setup({ dim: true, lapses: 2 });
    const a = (await (await issue(relight(first.id))).json()) as { promptId: string };
    const b = (await (await issue(relight(first.id))).json()) as { promptId: string };
    expect(b.promptId).toBe(a.promptId);
  });

  it('is refused on a weekday, for a lit node, and with a bad body', async () => {
    const { first } = await setup({ dim: true, lapses: 2 });
    setClock(SUNDAY + DAY);
    expect((await issue(relight(first.id))).status).toBe(409);
    setClock(SUNDAY - DAY); // Saturday
    expect((await issue(relight(first.id))).status).toBe(409);
    await prisma.nodeMemory.updateMany({ data: { dimmedAt: null } });
    setClock(SUNDAY);
    expect((await issue(relight(first.id))).status).toBe(409);
    expect((await issue({ kind: 'QUIZ', skill: first.id, relight: true })).status).toBe(400);
    expect((await issue({ kind: 'ECHO', relight: true })).status).toBe(400);
  });

  it('does not belong to another learner', async () => {
    const { first } = await setup({ dim: true, lapses: 2 });
    signInAs(await createUser());
    expect((await issue(relight(first.id))).status).toBe(409);
  });

  it('a relight card answered after the Sunday changes nothing', async () => {
    const { user, first } = await setup({ dim: true, lapses: 2 });
    const { promptId } = (await (await issue(relight(first.id))).json()) as { promptId: string };
    await act(promptId, { action: 'open' });
    setClock(SUNDAY + DAY);
    const key = (await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } })).answer as { index: number };
    await act(promptId, { action: 'answer', response: { choice: key.index, confidence: 'think' } });
    expect(await mem(user.id)).toMatchObject({ rightInARow: 0 });
    expect((await mem(user.id)).dimmedAt).not.toBeNull();
  });

  it('an echo answered early on a weekday still moves nothing', async () => {
    const { user, first } = await setup({ dim: true, lapses: 2 });
    setClock(SUNDAY + DAY);
    expect((await issue({ kind: 'ECHO', skill: first.id })).status).toBe(409);
    expect((await mem(user.id)).rightInARow).toBe(0);
  });
});

describe('today: aura and titles', () => {
  it('derives Aura from the best score and the box, and it falls after a lapse', async () => {
    const { user, first } = await setup({ box: 3, lapses: 0, dueAt: new Date(Date.now() - HOUR) });
    const assessment = await prisma.assessment.create({
      data: {
        type: 'REASONING',
        title: 'T',
        description: 'T',
        skillId: first.id,
        difficulty: 'BEGINNER',
      },
    });
    await prisma.assessmentResult.create({
      data: { userId: user.id, assessmentId: assessment.id, score: 84, maxScore: 100, timeSpent: 10, passed: true },
    });
    const t0 = await today();
    expect(t0.aura).toBe(8 + 2 * 3);
    expect(t0.titles.filter((t) => t.earned).map((t) => t.name)).toEqual(['First proof']);
    expect(t0.relightOpen).toBe(true);
    await play({ kind: 'ECHO' }, false); // a miss: box 0, first lapse
    expect((await today()).aura).toBe(8);
    await prisma.nodeMemory.updateMany({ data: { dueAt: new Date(Date.now() - HOUR) } });
    await play({ kind: 'ECHO' }, false); // second lapse in a row: dim, halved
    const t2 = await today();
    expect(t2.aura).toBe(4);
    expect(t2.dim).toHaveLength(1);
  });

  it('does not count a placed node, and earns the branch title when every node is passed', async () => {
    const { user, second, third } = await setup({});
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: second.id, status: 'LOCKED', placedAt: new Date(), placementScore: 90 },
    });
    expect((await today()).aura).toBe(2 * 2);
    for (const n of [second, third]) {
      await prisma.userSkillProgress.upsert({
        where: { userId_skillId: { userId: user.id, skillId: n.id } },
        update: { completedAt: new Date(), status: 'COMPLETED' },
        create: { userId: user.id, skillId: n.id, status: 'COMPLETED', completedAt: new Date() },
      });
    }
    const names = (await today()).titles.filter((t) => t.earned).map((t) => t.name);
    expect(names).toEqual(['First proof', 'Core complete']);
  });
});

describe('relight limits', () => {
  const relight = (skill: string) => ({ kind: 'ECHO', skill, relight: true });

  it('hands a dim node that is still due its scheduled echo, which pays and moves the schedule', async () => {
    const { user, first } = await setup({ dim: true, lapses: 2, box: 1, dueAt: new Date(Date.now() - 60 * HOUR) });
    const { promptId, result } = await play(relight(first.id), true);
    const stored = await prisma.playPrompt.findUniqueOrThrow({ where: { id: promptId } });
    expect((stored.answer as { relight?: boolean }).relight).toBeUndefined();
    expect(result.xp).toBe(3);
    const after = await mem(user.id);
    expect(after).toMatchObject({ box: 2, rightInARow: 1 });
    expect(after.dueAt.getTime()).toBeGreaterThan(Date.now());
    expect(after.dimmedAt).not.toBeNull();
  });

  it('allows six relight cards per node per play day and refuses the seventh', async () => {
    const { first } = await setup({ dim: true, lapses: 2 });
    for (let i = 0; i < 6; i++) await play(relight(first.id), false);
    expect((await issue(relight(first.id))).status).toBe(409);
    setClock(SUNDAY + 7 * DAY); // the next Sunday is a new play day
    expect((await issue(relight(first.id))).status).toBe(200);
  });

  it('refuses a node that was not passed or whose skill is retired', async () => {
    const { user, first, second } = await setup({ dim: true, lapses: 2 });
    await bank(second.id, 2);
    await prisma.nodeMemory.create({
      data: { userId: user.id, skillId: second.id, dueAt: new Date(Date.now() + DAY), dimmedAt: new Date() },
    });
    expect((await issue(relight(second.id))).status).toBe(409);
    await prisma.skillNode.update({ where: { id: first.id }, data: { retiredAt: new Date() } });
    expect((await issue(relight(first.id))).status).toBe(409);
  });

  it('rejects relight with retryOf, firstWin, no skill or another kind', async () => {
    const { first } = await setup({ dim: true, lapses: 2 });
    const bad = [
      { kind: 'PARSONS', skill: first.id, relight: true },
      { kind: 'ECHO', relight: true },
      { kind: 'ECHO', skill: first.id, relight: true, retryOf: 'x' },
      { kind: 'ECHO', skill: first.id, relight: true, firstWin: true },
      { kind: 'ECHO', skill: first.id, relight: false },
    ];
    for (const body of bad) expect((await issue(body)).status).toBe(400);
  });
});
