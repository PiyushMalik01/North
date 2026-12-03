import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { prisma } from '@/lib/prisma';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { refreshAttributes } from './attributes';
import { readProgress } from './service';

// Noon UTC is 17:30 IST: the same play day as 18:29:59Z, the day before 18:30:00Z.
const NOW = new Date('2026-12-10T12:00:00Z');
const NEXT_DAY = new Date('2026-12-11T12:00:00Z');

/** Counts the writes that reach the attributesAt column, whoever makes them. */
beforeAll(async () => {
  await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "AttrWrites" (id serial PRIMARY KEY)`);
  await prisma.$executeRawUnsafe(
    `CREATE OR REPLACE FUNCTION attr_writes_fn() RETURNS trigger AS $$ BEGIN INSERT INTO "AttrWrites" DEFAULT VALUES; RETURN NEW; END $$ LANGUAGE plpgsql`
  );
  await prisma.$executeRawUnsafe(
    `CREATE OR REPLACE TRIGGER attr_writes_t AFTER UPDATE OF "attributesAt" ON "UserProfile" FOR EACH ROW EXECUTE FUNCTION attr_writes_fn()`
  );
});
afterAll(async () => {
  await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS attr_writes_t ON "UserProfile"`);
  await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS attr_writes_fn()`);
  await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "AttrWrites"`);
});
const writes = async () => (await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "AttrWrites"`)[0].n;

async function learner(profile: Record<string, unknown> = {}) {
  const user = await createUser();
  await prisma.userProfile.create({ data: { userId: user.id, onboardingCompleted: true, ...profile } });
  return user;
}
const attrs = async (userId: string) => {
  const p = await prisma.userProfile.findUniqueOrThrow({ where: { userId } });
  return { depth: p.depth, execution: p.execution, consistency: p.consistency, collaboration: p.collaboration, clarity: p.clarity, at: p.attributesAt };
};

async function skillTest(userId: string, skillId: string, score: number) {
  const a = await prisma.assessment.create({
    data: { type: 'SKILL', title: 't', description: 'd', skillId, difficulty: 'BEGINNER' },
  });
  await prisma.assessmentResult.create({
    data: { userId, assessmentId: a.id, score, maxScore: 100, timeSpent: 1, passed: true },
  });
  return a;
}

describe('refreshAttributes', () => {
  it('keeps the onboarding values for a learner with no activity', async () => {
    // Sliders of a Builder who paces in marathons: ship (80) and measured (30).
    const user = await learner({ theoryVsHandsOn: 80, sprintVsMarathon: 30, depth: 45, execution: 70, consistency: 65 });
    await refreshAttributes(user.id, NOW);
    const got = await attrs(user.id);
    expect(got).toMatchObject({ depth: 45, execution: 70, consistency: 65, collaboration: 50, clarity: 50 });
    expect(got.at).toEqual(NOW);
  });

  it('does not drift: the base comes from the answers, not the stored columns', async () => {
    const user = await learner({ theoryVsHandsOn: 80, depth: 99 });
    await refreshAttributes(user.id, NOW);
    expect((await attrs(user.id)).depth).toBe(45);
  });

  it('raises depth for a passed skill test', async () => {
    const user = await learner();
    const { first } = await createSkillTree();
    await skillTest(user.id, first.id, 90);
    await refreshAttributes(user.id, NOW);
    expect((await attrs(user.id)).depth).toBe(54); // 50 + (90 - 50) * 1/10
  });

  it('moves clarity for a graded reasoning section only', async () => {
    const user = await learner();
    const { first } = await createSkillTree();
    const a = await prisma.assessment.create({
      data: { type: 'SKILL', title: 't', description: 'd', skillId: first.id, difficulty: 'BEGINNER' },
    });
    const attempt = (status: 'GRADED' | 'PENDING_REVIEW') =>
      prisma.assessmentAttempt.create({
        data: {
          userId: user.id, assessmentId: a.id, status,
          sections: { create: { kind: 'REASONING', score: status === 'GRADED' ? 9 : null, maxScore: 10, questionIds: [] } },
        },
      });
    await attempt('PENDING_REVIEW');
    await refreshAttributes(user.id, NOW);
    expect((await attrs(user.id)).clarity).toBe(50);
    await attempt('GRADED');
    await refreshAttributes(user.id, NOW, { force: true });
    expect((await attrs(user.id)).clarity).toBe(57); // 50 + (90 - 50) * 1/6
  });

  it('moves collaboration for awards received and study hubs joined', async () => {
    const user = await learner();
    const giver = await createUser();
    const community = await prisma.community.create({ data: { slug: 'c', name: 'c', description: 'c' } });
    const post = await prisma.post.create({ data: { communityId: community.id, authorId: user.id, title: 't', body: 'b' } });
    await prisma.award.create({ data: { giverId: giver.id, receiverId: user.id, postId: post.id, kind: 'HELPFUL' } });
    const hub = await prisma.thread.create({ data: { type: 'GROUP', name: 'hub' } });
    const dm = await prisma.thread.create({ data: { type: 'DM' } });
    await prisma.threadParticipant.createMany({
      data: [{ threadId: hub.id, userId: user.id }, { threadId: dm.id, userId: user.id }],
    });
    await refreshAttributes(user.id, NOW);
    expect((await attrs(user.id)).collaboration).toBe(54); // 50 + (68 - 50) * 2/10, the DM does not count
  });

  it('buckets activity into IST days', async () => {
    const log = (userId: string, iso: string, xpEarned = 10) =>
      prisma.activityLog.create({ data: { userId, action: 'a', xpEarned, createdAt: new Date(iso) } });
    // 18:29:59Z and 18:30:00Z are one second apart and on two IST days.
    const two = await learner();
    await log(two.id, '2026-12-09T18:29:59Z');
    await log(two.id, '2026-12-09T18:30:00Z');
    await refreshAttributes(two.id, NOW);
    expect((await attrs(two.id)).consistency).toBe(47); // 50 + (7.1 - 50) * 2/28

    // 18:30:00Z and 20:00Z are one IST day; a zero-XP row on an earlier day is not activity.
    const one = await learner();
    await log(one.id, '2026-12-09T18:30:00Z');
    await log(one.id, '2026-12-09T20:00:00Z');
    await log(one.id, '2026-12-08T12:00:00Z', 0);
    await refreshAttributes(one.id, NOW);
    expect((await attrs(one.id)).consistency).toBe(48); // 50 + (3.6 - 50) * 1/28
  });

  it('writes once per play day, and again on the next one', async () => {
    const user = await learner();
    const { first } = await createSkillTree();
    await refreshAttributes(user.id, NOW);
    expect(await writes()).toBe(1);

    await skillTest(user.id, first.id, 90);
    const before = await writes();
    await refreshAttributes(user.id, new Date(NOW.getTime() + 3_600_000));
    expect(await writes()).toBe(before);

    await refreshAttributes(user.id, NEXT_DAY);
    expect(await writes()).toBe(before + 1);
    expect((await attrs(user.id)).depth).toBe(54);
  });

  it('writes once when two reads happen together', async () => {
    const user = await learner();
    await Promise.all([refreshAttributes(user.id, NOW), refreshAttributes(user.id, NOW)]);
    expect(await writes()).toBe(1);
  });

  it('leaves a profile that has not finished onboarding alone', async () => {
    const user = await learner({ onboardingCompleted: false });
    await refreshAttributes(user.id, NOW, { force: true });
    expect(await writes()).toBe(0);
    expect((await attrs(user.id)).at).toBeNull();
  });

  it('runs the same number of queries however many tests were passed', async () => {
    const queries = vi.spyOn(pg.Client.prototype, 'query');
    const count = async (userId: string) => {
      queries.mockClear();
      await refreshAttributes(userId, NOW, { force: true });
      return queries.mock.calls.length;
    };
    const few = await learner();
    const many = await learner();
    const { first, second, third } = await createSkillTree();
    await skillTest(few.id, first.id, 80);
    for (const node of [first, second, third]) await skillTest(many.id, node.id, 80);
    const a = await count(few.id);
    const b = await count(many.id);
    queries.mockRestore();
    expect(b).toBe(a);
  });
});

describe('readProgress', () => {
  it('returns refreshed attributes on the first read of a day', async () => {
    const user = await learner();
    const { first } = await createSkillTree();
    await skillTest(user.id, first.id, 90);
    expect((await readProgress(user.id)).attributes.depth).toBe(54);
  });
});
