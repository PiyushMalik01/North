import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { seedQuests } from '../../../../prisma/seeds/quests';
import { POST as postClaim } from './[key]/claim/route';
import { listQuests } from '@/lib/quests/service';
import { playDay } from '@/lib/play/rules';
import { createCourse, createUser } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const WED = new Date('2026-12-09T06:00:00Z');
const progress = async (userId: string, key: string, now = WED) =>
  (await listQuests(userId, now)).find((q) => q.key === key)!;
const claim = (key: string) =>
  postClaim(new Request(`http://localhost/api/quests/${key}/claim`, { method: 'POST', body: '{}' }), {
    params: Promise.resolve({ key }),
  });

let userId: string;
beforeEach(async () => {
  await seedQuests(prisma);
  const user = await createUser();
  userId = user.id;
  signInAs(user);
});

const echo = (at: Date, correct = true, relight = false) =>
  prisma.playPrompt.create({
    data: {
      userId, kind: 'ECHO', ref: 'q', variant: 0, day: playDay(at), payload: {},
      answer: relight ? { relight: true } : {}, answeredAt: at, correct,
    },
  });

describe('weekly-echoes', () => {
  it('counts right echoes of this week, not relight cards, wrong answers or last week', async () => {
    await echo(new Date('2026-12-07T01:00:00Z'));
    await echo(new Date('2026-12-07T02:00:00Z'), false);
    await echo(new Date('2026-12-07T03:00:00Z'), true, true);
    await echo(new Date('2026-12-06T18:29:59Z')); // Sunday IST, last week
    const q = await progress(userId, 'weekly-echoes');
    expect([q.progress, q.target, q.state, q.reward]).toEqual([1, 10, 'open', 150]);
  });

  it('is claimable at ten and a claim pays once', async () => {
    for (let i = 0; i < 10; i++) await echo(new Date());
    expect((await progress(userId, 'weekly-echoes', new Date())).state).toBe('claimable');
    const statuses = (await Promise.all([claim('weekly-echoes'), claim('weekly-echoes')])).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 409]);
    expect((await prisma.userProfile.findUnique({ where: { userId } }))?.xp).toBe(150);
  });
});

describe('weekly-one-shots', () => {
  it('counts solved PREDICT puzzles of this week only', async () => {
    const days = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'];
    for (const [i, d] of days.entries()) {
      const puzzle = await prisma.dailyPuzzle.create({
        data: { kind: 'PREDICT', day: new Date(d), number: i + 1, ref: 'k' },
      });
      await prisma.dailyPuzzleAttempt.create({
        data: { puzzleId: puzzle.id, userId, variant: 0, guesses: [], solved: i !== 3 },
      });
    }
    const q = await progress(userId, 'weekly-one-shots');
    expect([q.progress, q.target]).toEqual([2, 3]);
  });
});

describe('weekly-runs', () => {
  it('counts run days of this IST week, not last week, and is claimable at three', async () => {
    const course = await createCourse({ materials: 4 });
    const days = ['2026-12-06T18:29:59Z', '2026-12-06T18:30:00Z', '2026-12-08T05:00:00Z', '2026-12-09T05:00:00Z'];
    for (const [i, m] of course.materials.entries()) {
      const at = new Date(days[i]);
      await prisma.userMaterialProgress.create({ data: { userId, materialId: m.id, completedAt: at } });
      for (const action of ['lesson.checkpoint', 'lesson.explain'])
        await prisma.activityLog.create({ data: { userId, action, createdAt: at } });
      await prisma.codeSubmission.create({ data: { userId, challengeId: 'c', source: 'x', passed: true, createdAt: at } });
    }
    // Sunday IST (last week) is not counted: Monday, Tuesday and Wednesday are.
    const q = await progress(userId, 'weekly-runs');
    expect([q.progress, q.target, q.reward, q.state]).toEqual([3, 3, 200, 'claimable']);
    await prisma.codeSubmission.deleteMany({ where: { createdAt: new Date(days[1]) } });
    expect((await progress(userId, 'weekly-runs')).state).toBe('open');
  });
});
