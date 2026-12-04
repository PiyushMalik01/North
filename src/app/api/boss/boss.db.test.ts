import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import type { AttemptDTO } from '@/lib/assessments/types';
import { GET as getBoss, POST as postBoss } from './route';
import { GET as getAttempt } from '../assessments/attempts/[id]/route';
import { POST as postSection } from '../assessments/attempts/[id]/sections/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const start = () => postBoss(jsonRequest('/api/boss', { branch: 'core' }), NO_PARAMS);
const startOk = async () => ((await (await start()).json()) as { attempt: AttemptDTO }).attempt;
const bosses = async () =>
  ((await (await getBoss(getRequest('/api/boss'), NO_PARAMS)).json()) as {
    bosses: { state: string; remaining: number; nextAt: string | null; attemptId: string | null; best: number | null; defeatedAt: string | null }[];
  }).bosses[0];
const section = (id: string, body: unknown) =>
  postSection(jsonRequest(`/api/assessments/attempts/${id}/sections`, body), ctx(id));
const read = async (id: string) =>
  (
    (await (await getAttempt(getRequest(`/api/assessments/attempts/${id}`), ctx(id))).json()) as {
      attempt: AttemptDTO;
    }
  ).attempt;

/** Sit every phase of a boss: option 1 is right on every question, 0 is wrong. */
async function sit(attempt: AttemptDTO, right: boolean) {
  for (const s of attempt.sections) {
    await section(attempt.id, { kind: s.kind, action: 'open' });
    const answers = Array.from({ length: s.questionCount }, () => (right ? 1 : 0));
    await section(attempt.id, { kind: s.kind, action: 'submit', answers });
  }
  return read(attempt.id);
}

let batch = 0;
async function seed(options: { perNode?: number; prove?: boolean } = {}) {
  const made = await createSkillTree({ slug: 'web-development' });
  const nodes = [made.first, made.second, made.third];
  for (const n of nodes) {
    batch += 1;
    await prisma.question.createMany({
      data: Array.from({ length: options.perNode ?? 6 }, (_, i) => ({
        key: `${n.id}-${batch}-${i}`,
        skillId: n.id,
        kind: 'QUIZ' as const,
        prompt: `Q ${n.slug} ${i}`,
        options: ['a', 'b', 'c'],
        answerIndex: 1,
        practice: true,
      })),
    });
  }
  const user = await createUser();
  signInAs(user);
  if (options.prove !== false) await prove(user.id, nodes.map((n) => n.id));
  return { ...made, nodes, user };
}

const prove = (userId: string, skillIds: string[]) =>
  prisma.userSkillProgress.createMany({
    data: skillIds.map((skillId) => ({
      userId,
      skillId,
      status: 'COMPLETED' as const,
      progressPercent: 100,
      completedAt: new Date(),
    })),
  });

/** Pretend the attempt started `hours` ago, so the cooldown can pass. */
const age = (id: string, hours: number) =>
  prisma.assessmentAttempt.update({
    where: { id },
    data: { startedAt: new Date(Date.now() - hours * 3_600_000) },
  });

describe('branch boss', () => {
  it('stays locked until every live node is proven; a retired node does not block', async () => {
    const { nodes, third, user } = await seed({ prove: false });
    await prove(user.id, [nodes[0].id]);
    expect(await bosses()).toMatchObject({ state: 'locked', remaining: 2 });
    expect((await start()).status).toBe(409);
    await prisma.skillNode.update({ where: { id: third.id }, data: { retiredAt: new Date() } });
    expect(await bosses()).toMatchObject({ state: 'locked', remaining: 1 });
    await prove(user.id, [nodes[1].id]);
    expect(await bosses()).toMatchObject({ state: 'ready', remaining: 0 });
    expect((await start()).status).toBe(200);
  });

  it('resumes the running attempt, creates one for two starts at once, and hides an unreadable tree', async () => {
    const { tree } = await seed();
    const [a, b] = await Promise.all([start(), start()]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(await prisma.assessmentAttempt.count()).toBe(1);
    const running = await bosses();
    expect(running.state).toBe('running');
    expect((await startOk()).id).toBe(running.attemptId);

    await prisma.skillTree.update({ where: { id: tree.id }, data: { published: false } });
    expect((await start()).status).toBe(404);
    expect(await (await getBoss(getRequest('/api/boss'), NO_PARAMS)).json()).toEqual({ bosses: [] });
  });

  it('opens again 48 hours after the last start, and refuses before', async () => {
    await seed();
    const first = await startOk();
    await prisma.assessmentAttempt.update({
      where: { id: first.id },
      data: { deadlineAt: new Date(Date.now() - 60_000) },
    });
    const early = await start(); // the expired attempt is closed, then the cooldown says no
    expect(early.status).toBe(409);
    expect(((await early.json()) as { error: string }).error).toContain('opens again at');
    expect(await bosses()).toMatchObject({ state: 'cooling' });
    expect((await bosses()).nextAt).not.toBeNull();
    await age(first.id, 49);
    expect((await bosses()).state).toBe('ready');
    expect((await startOk()).id).not.toBe(first.id);
  });

  it('is not ready with fewer than ten practice questions', async () => {
    await seed({ perNode: 3 });
    expect((await start()).status).toBe(409);
  });

  it('deals two phases without a repeated question, defeats at 70 percent and pays 150 XP once', async () => {
    const { user, nodes } = await seed();
    const attempt = await startOk();
    expect(attempt.type).toBe('BOSS');
    expect(attempt.sections.map((s) => s.kind)).toEqual(['QUIZ', 'RAPID_FIRE']);
    const dealt = await prisma.attemptSection.findMany({ where: { attemptId: attempt.id } });
    const ids = dealt.flatMap((s) => s.questionIds);
    expect(ids.length).toBe(new Set(ids).size);
    expect(ids.length).toBe(18);
    expect(dealt.find((s) => s.kind === 'QUIZ')!.questionIds.length).toBe(11);

    const done = await sit(attempt, true);
    expect([done.status, done.passed, done.xpAwarded]).toEqual(['GRADED', true, 150]);
    const xp = () => prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect((await xp()).xp).toBe(150);
    expect(await prisma.assessmentResult.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.userSkillProgress.count({ where: { userId: user.id } })).toBe(nodes.length);
    expect(await prisma.activityLog.count({ where: { userId: user.id, action: 'boss.defeated' } })).toBe(1);
    expect(await bosses()).toMatchObject({ state: 'cooling', best: 100 });
    expect((await bosses()).defeatedAt).not.toBeNull();

    // Fight again under the cooldown: a second defeat pays nothing.
    await age(attempt.id, 49);
    expect((await bosses()).state).toBe('defeated');
    const again = await sit(await startOk(), true);
    expect([again.passed, again.xpAwarded]).toEqual([true, 0]);
    expect((await xp()).xp).toBe(150);
    expect(await prisma.activityLog.count({ where: { userId: user.id, action: 'boss.defeated' } })).toBe(1);
  });

  it('pays nothing for a fail, and a timed-out boss still counts when the saved answers reach the mark', async () => {
    const { user } = await seed();
    const lost = await sit(await startOk(), false);
    expect([lost.passed, lost.xpAwarded]).toEqual([false, 0]);
    expect(await prisma.activityLog.count({ where: { userId: user.id, action: 'boss.defeated' } })).toBe(0);

    await age(lost.id, 49);
    const attempt = await startOk();
    for (const s of attempt.sections) {
      await section(attempt.id, { kind: s.kind, action: 'open' });
      await section(attempt.id, {
        kind: s.kind,
        action: 'save',
        answers: Array.from({ length: s.questionCount }, () => 1),
      });
    }
    await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { deadlineAt: new Date(Date.now() - 60_000) },
    });
    const closed = await read(attempt.id);
    expect([closed.status, closed.passed, closed.xpAwarded]).toEqual(['GRADED', true, 150]);
  });

  it('counts a placed node like the unlock rule does, and never deals a proving-bank question', async () => {
    const { nodes, user, first } = await seed({ prove: false });
    await prove(user.id, [nodes[0].id, nodes[1].id]);
    expect(await bosses()).toMatchObject({ state: 'locked', remaining: 1 });
    // A placed node clears its dependents, so it clears the boss gate too.
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: nodes[2].id, status: 'IN_PROGRESS', placedAt: new Date() },
    });
    expect(await bosses()).toMatchObject({ state: 'ready', remaining: 0 });

    await prisma.question.createMany({
      data: Array.from({ length: 10 }, (_, i) => ({
        key: `bank-${first.id}-${i}`,
        skillId: first.id,
        kind: 'QUIZ' as const,
        prompt: `BANK ${i}`,
        options: ['a', 'b', 'c'],
        answerIndex: 1,
        practice: false,
      })),
    });
    const attempt = await startOk();
    const ids = (await prisma.attemptSection.findMany({ where: { attemptId: attempt.id } })).flatMap(
      (s) => s.questionIds
    );
    expect(await prisma.question.count({ where: { id: { in: ids }, practice: false } })).toBe(0);
  });
});
