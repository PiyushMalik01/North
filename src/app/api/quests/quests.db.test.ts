import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { seedQuests } from '../../../../prisma/seeds/quests';
import { GET as getQuests } from './route';
import { POST as postClaim } from './[key]/claim/route';
import { POST as postLesson } from '../skills/[id]/lessons/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import type { QuestDTO } from '@/lib/quests/rules';

beforeEach(async () => {
  await seedQuests(prisma);
});

const list = async () => {
  const res = await getQuests(getRequest('/api/quests'), NO_PARAMS);
  const body = (await res.json()) as { quests: QuestDTO[] };
  return { res, quests: body.quests };
};
const quest = async (key: string) => (await list()).quests.find((q) => q.key === key)!;
const claim = (key: string) =>
  postClaim(jsonRequest(`/api/quests/${key}/claim`, {}), { params: Promise.resolve({ key }) });
const xpOf = async (userId: string) =>
  (await prisma.userProfile.findUnique({ where: { userId } }))?.xp ?? 0;

/** Two lessons done, the way a learner would do them. */
async function tickLessons(undo = 0) {
  const { first } = await createSkillTree();
  const call = (id: string, done: boolean) =>
    postLesson(jsonRequest(`/api/skills/${first.id}/lessons`, { contentId: id, done }), {
      params: Promise.resolve({ id: first.id }),
    });
  for (const l of first.content) await call(l.id, true);
  for (const l of first.content.slice(0, undo)) await call(l.id, false);
}

describe('quests API', () => {
  it('refuses an anonymous caller', async () => {
    expect((await list()).res.status).toBe(401);
    expect((await claim('daily-lessons')).status).toBe(401);
  });

  it('lists only quests that have a rule', async () => {
    signInAs(await createUser());
    await prisma.quest.create({
      data: { key: 'stray', type: 'SKILL', title: 'Stray', description: 'No rule', reward: 5 },
    });
    const { quests } = await list();
    expect(quests).toHaveLength(10);
    expect(quests.find((q) => q.key === 'stray')).toBeUndefined();
    expect(quests.every((q) => q.state === 'open' && q.progress === 0)).toBe(true);
  });

  it('answers 404 for an unknown key and 409 when not reached', async () => {
    const user = await createUser();
    signInAs(user);
    expect((await claim('nope')).status).toBe(404);
    expect((await claim('daily-lessons')).status).toBe(409);
    expect(await xpOf(user.id)).toBe(0);
  });

  it('pays the reward once, even for parallel claims', async () => {
    const user = await createUser();
    signInAs(user);
    await tickLessons();
    const before = await xpOf(user.id);
    expect((await quest('daily-lessons')).state).toBe('claimable');

    const statuses = (await Promise.all([claim('daily-lessons'), claim('daily-lessons')])).map(
      (r) => r.status
    );
    expect(statuses.sort()).toEqual([200, 409]);
    expect(await xpOf(user.id)).toBe(before + 40);
    expect((await quest('daily-lessons')).state).toBe('claimed');
  });

  it('does not let the paid reward count as progress', async () => {
    const user = await createUser();
    signInAs(user);
    await tickLessons();
    await claim('daily-lessons');
    expect((await quest('weekly-active-days')).progress).toBe(1);
    expect((await quest('weekly-lessons')).progress).toBe(2);
  });

  it('opens a daily quest again the next day', async () => {
    const user = await createUser();
    signInAs(user);
    await tickLessons();
    await claim('daily-lessons');

    const back = new Date(Date.now() - 2 * 86_400_000);
    await prisma.userQuest.updateMany({ data: { completedAt: back } });
    await prisma.activityLog.updateMany({ data: { createdAt: back } });
    await prisma.userContentProgress.updateMany({ data: { completedAt: back } });
    expect((await quest('daily-lessons')).state).toBe('open');

    await tickLessons();
    expect((await quest('daily-lessons')).state).toBe('claimable');
    expect((await claim('daily-lessons')).status).toBe(200);
    expect(await prisma.userQuest.count()).toBe(1);
  });

  it('takes progress back when a lesson is un-ticked', async () => {
    const user = await createUser();
    signInAs(user);
    await tickLessons(1);
    const q = await quest('daily-lessons');
    expect([q.progress, q.state]).toEqual([1, 'open']);
    expect((await claim('daily-lessons')).status).toBe(409);
  });

  it('does not let an un-tick of an older lesson cancel a new one', async () => {
    const user = await createUser();
    signInAs(user);
    // Two lessons ticked yesterday, one of them un-ticked today.
    await tickLessons();
    await prisma.userContentProgress.updateMany({
      where: { userId: user.id },
      data: { completedAt: new Date(Date.now() - 86_400_000) },
    });
    const old = await prisma.userContentProgress.findFirstOrThrow({ where: { userId: user.id } });
    await prisma.userContentProgress.delete({ where: { id: old.id } });
    await prisma.activityLog.create({
      data: { userId: user.id, action: 'lesson.uncompleted', xpEarned: -10 },
    });
    // Two new lessons today still count in full.
    await tickLessons();
    expect((await quest('daily-lessons')).progress).toBe(2);
    expect((await claim('daily-lessons')).status).toBe(200);
  });

  it('never pays a once quest twice', async () => {
    const user = await createUser();
    signInAs(user);
    const { first } = await createSkillTree();
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: first.id, status: 'COMPLETED', completedAt: new Date() },
    });
    expect((await claim('prove-first-skill')).status).toBe(200);
    expect((await claim('prove-first-skill')).status).toBe(409);

    await prisma.userQuest.updateMany({ data: { completedAt: new Date('2020-01-01') } });
    expect((await quest('prove-first-skill')).state).toBe('claimed');
    expect((await claim('prove-first-skill')).status).toBe(409);
    expect(await xpOf(user.id)).toBe(250);
  });
});
