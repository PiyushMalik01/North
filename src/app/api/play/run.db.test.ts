import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET as getRun } from './run/route';
import { readRun, type RunDTO } from '@/lib/play/run';
import { playDay } from '@/lib/play/rules';
import { NO_PARAMS, createCourse, createSkillTree, createUser, getRequest } from '@/test/db/helpers';
import { addMember, createCollege } from '@/test/db/college-members';
import { signInAs } from '@/test/db/session';

const WED = new Date('2026-12-09T06:00:00Z');
const stateOf = (run: RunDTO) => Object.fromEntries(run.steps.map((s) => [s.id, s.state]));

let userId: string;
let materials: { id: string }[];
beforeEach(async () => {
  const user = await createUser();
  userId = user.id;
  signInAs(user);
  materials = (await createCourse({ materials: 8 })).materials;
});

const echo = (at: Date, extra: { relight?: boolean; correct?: boolean } = {}) =>
  prisma.playPrompt.create({
    data: {
      userId, kind: 'ECHO', ref: 'q', variant: 0, day: playDay(at), payload: {},
      answer: extra.relight ? { relight: true } : {}, answeredAt: at, correct: extra.correct ?? true,
    },
  });
const material = (at: Date, i = 0) =>
  prisma.userMaterialProgress.create({ data: { userId, materialId: materials[i].id, completedAt: at } });
const log = (action: string, createdAt: Date) =>
  prisma.activityLog.create({ data: { userId, action, createdAt } });
const code = (createdAt: Date, passed = true) =>
  prisma.codeSubmission.create({ data: { userId, challengeId: 'c', source: 'x', passed, createdAt } });
/** All four steps ticked on the IST day of `at`. */
async function fullDay(at: Date, i: number) {
  await echo(at);
  await material(at, i);
  await log('lesson.checkpoint', at);
  await code(at);
  await log('lesson.explain', at);
}

describe('GET /api/play/run', () => {
  it('refuses an anonymous caller', async () => {
    const { signOut } = await import('@/test/db/session');
    signOut();
    expect((await getRun(getRequest('/api/play/run'), NO_PARAMS)).status).toBe(401);
  });

  it('gives a new learner open steps and no finished run', async () => {
    const res = await getRun(getRequest('/api/play/run'), NO_PARAMS);
    const run = (await res.json()) as RunDTO;
    expect(res.status).toBe(200);
    expect(run.steps.map((s) => s.id)).toEqual(['echoes', 'lesson', 'code', 'explain']);
    expect(run.steps.every((s) => s.state !== 'done')).toBe(true);
    expect([run.done, run.runsThisWeek, run.next]).toEqual([false, 0, 'code']);
  });

  it('points the lesson step at the recommended skill', async () => {
    const { first } = await createSkillTree();
    const run = await readRun(userId, WED);
    expect(run.steps[1]).toMatchObject({ state: 'todo', href: `/skills/${first.slug}` });
  });

  it('ticks echoes from an answer', async () => {
    const { first } = await createSkillTree();
    await prisma.nodeMemory.create({ data: { userId, skillId: first.id, dueAt: new Date('2026-12-09T00:00:00Z') } });
    await echo(new Date('2026-12-09T01:00:00Z'));
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('done');
    await prisma.nodeMemory.update({ where: { userId_skillId: { userId, skillId: first.id } }, data: { dueAt: new Date('2026-12-20T00:00:00Z') } });
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('done');
  });

  it('counts no due echo on a tree the learner cannot read', async () => {
    const college = await createCollege(`r${Date.now()}.edu`);
    await addMember(college.id, 'STUDENT', userId);
    const { first, tree } = await createSkillTree();
    await prisma.skillTree.update({ where: { id: tree.id }, data: { ownerType: 'COLLEGE', collegeId: college.id } });
    await prisma.nodeMemory.create({ data: { userId, skillId: first.id, dueAt: new Date('2026-12-09T00:00:00Z') } });
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('todo');
    await prisma.collegeMember.delete({ where: { userId } });
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('skipped');
    const open = await createSkillTree();
    await prisma.nodeMemory.create({ data: { userId, skillId: open.first.id, dueAt: new Date('2026-12-09T00:00:00Z') } });
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('todo');
  });

  it('does not tick echoes from a Sunday relight card', async () => {
    await echo(WED, { relight: true });
    expect(stateOf(await readRun(userId, WED)).echoes).toBe('skipped');
  });

  it('ticks the lesson only from finished material and a checkpoint together', async () => {
    await material(WED);
    expect(stateOf(await readRun(userId, WED)).lesson).toBe('skipped');
    const { first } = await createSkillTree();
    expect(first.slug).toBeTruthy();
    expect(stateOf(await readRun(userId, WED)).lesson).toBe('todo');
    await log('lesson.checkpoint', WED);
    expect(stateOf(await readRun(userId, WED)).lesson).toBe('done');
  });

  it('ticks a checkpoint alone as nothing', async () => {
    await log('lesson.checkpoint', WED);
    expect(stateOf(await readRun(userId, WED)).lesson).not.toBe('done');
  });

  it('ticks code from a pass only, and explain from either explain row', async () => {
    await code(WED, false);
    expect(stateOf(await readRun(userId, WED)).code).toBe('todo');
    await code(WED, true);
    expect(stateOf(await readRun(userId, WED)).code).toBe('done');
    expect(stateOf(await readRun(userId, WED)).explain).toBe('todo');
    await log('lesson.explain.ai', WED);
    expect(stateOf(await readRun(userId, WED)).explain).toBe('done');
  });

  it('does not tick today from rows of yesterday IST', async () => {
    const edge = new Date('2026-12-08T18:29:59Z'); // still Tuesday IST
    await code(edge);
    await log('lesson.explain', edge);
    await echo(edge);
    const run = await readRun(userId, new Date('2026-12-08T18:30:00Z')); // Wednesday IST began
    expect(stateOf(run)).toMatchObject({ code: 'todo', explain: 'todo', echoes: 'skipped' });
    const same = await readRun(userId, edge);
    expect(stateOf(same)).toMatchObject({ code: 'done', explain: 'done' });
  });

  it('counts finished run days of the IST week and nothing from last week', async () => {
    await fullDay(new Date('2026-12-06T18:29:59Z'), 0); // Sunday IST, last week
    await fullDay(new Date('2026-12-06T18:30:00Z'), 1); // Monday IST, first instant
    await fullDay(new Date('2026-12-08T05:00:00Z'), 2); // Tuesday
    await code(new Date('2026-12-09T05:00:00Z')); // Wednesday, one step only
    await log('lesson.explain', WED);
    const run = await readRun(userId, WED);
    expect([run.done, run.runsThisWeek]).toEqual([false, 2]);
    await echo(WED);
    const done = await readRun(userId, WED);
    expect([done.done, done.runsThisWeek]).toEqual([true, 3]);
    // A recommendation appearing later does not uncount a past day.
    await createSkillTree();
    expect((await readRun(userId, WED)).runsThisWeek).toBe(3);
  });
});
