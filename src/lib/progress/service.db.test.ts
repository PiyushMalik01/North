import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { applyActivity, ensureProfile, lockUser, readProgress } from './service';
import { createUser } from '@/test/db/helpers';

async function apply(userId: string, xp: number, action = 'test.action') {
  await prisma.$transaction(async (tx) => {
    await ensureProfile(tx, userId);
    await applyActivity(tx, userId, { action, xp });
  });
}

describe('applyActivity', () => {
  it('adds XP, derives the rank and writes one activity row', async () => {
    const user = await createUser();
    await apply(user.id, 600);

    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(600);
    expect(profile.rank).toBe('Explorer');
    expect(profile.dayStreak).toBe(1);

    const log = await prisma.activityLog.findMany({ where: { userId: user.id } });
    expect(log).toHaveLength(1);
    expect(log[0].xpEarned).toBe(600);
  });

  it('never lets XP go below zero', async () => {
    const user = await createUser();
    await apply(user.id, 10);
    await apply(user.id, -500);
    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(0);
    expect(profile.rank).toBe('Newcomer');
  });

  it('counts two actions on the same day as one streak day', async () => {
    const user = await createUser();
    await apply(user.id, 10);
    await apply(user.id, 10);
    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.dayStreak).toBe(1);
  });

  it('keeps every XP write when transactions run at the same time', async () => {
    const user = await createUser();
    await prisma.$transaction((tx) => ensureProfile(tx, user.id));
    await Promise.all(Array.from({ length: 8 }, () => apply(user.id, 10)));
    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(80);
  });

  it('creates a missing profile from racing paths without one of them failing', async () => {
    const user = await createUser();
    // One path ensures the profile first, the other takes the lock first.
    const lockFirst = () =>
      prisma.$transaction(async (tx) => {
        await lockUser(tx, user.id);
        await ensureProfile(tx, user.id);
        await applyActivity(tx, user.id, { action: 'test.action', xp: 10 });
      });
    await Promise.all(
      Array.from({ length: 8 }, (_, i) => (i % 2 ? lockFirst() : apply(user.id, 10)))
    );
    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(80);
  });

  it('keeps the streak for a zero-XP action but not for an un-tick', async () => {
    const user = await createUser();
    await apply(user.id, 10);
    const past = new Date(Date.now() - 86_400_000);
    await prisma.userProfile.update({
      where: { userId: user.id },
      data: { dayStreak: 5, lastActiveDate: past },
    });

    await apply(user.id, -10);
    const undone = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(undone.dayStreak).toBe(5);
    expect(undone.lastActiveDate?.getTime()).toBe(past.getTime());

    await apply(user.id, 0);
    const attempted = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(attempted.dayStreak).toBe(6);
  });

  describe('streak freezes', () => {
    const DAY = 86_400_000;
    // The same time of day N days ago, so it is exactly N IST days back.
    const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
    const seed = async (
      data: { dayStreak: number; streakFreezes?: number; longestStreak?: number; lastActiveDate: Date }
    ) => {
      const user = await createUser();
      await apply(user.id, 10);
      await prisma.userProfile.update({ where: { userId: user.id }, data });
      return user;
    };
    const profileOf = (id: string) => prisma.userProfile.findUniqueOrThrow({ where: { userId: id } });
    const freezeRows = (id: string) =>
      prisma.activityLog.findMany({ where: { userId: id, action: 'streak.freeze' } });

    it('earns a freeze when the streak reaches seven', async () => {
      const user = await seed({ dayStreak: 6, lastActiveDate: daysAgo(1) });
      await apply(user.id, 10);
      const p = await profileOf(user.id);
      expect(p).toMatchObject({ dayStreak: 7, streakFreezes: 1, longestStreak: 7 });
    });

    it('spends a freeze on a missed day and logs it', async () => {
      const user = await seed({ dayStreak: 4, streakFreezes: 1, lastActiveDate: daysAgo(2) });
      await apply(user.id, 10);
      const p = await profileOf(user.id);
      expect(p).toMatchObject({ dayStreak: 5, streakFreezes: 0 });

      const rows = await freezeRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0].xpEarned).toBe(0);
      expect(rows[0].details).toEqual({ day: new Date(daysAgo(1).getTime() + 19_800_000).toISOString().slice(0, 10) });
    });

    it('restarts without spending a freeze when the freezes do not cover the gap, keeping longest', async () => {
      const user = await seed({
        dayStreak: 9,
        streakFreezes: 1,
        longestStreak: 9,
        lastActiveDate: daysAgo(3),
      });
      await apply(user.id, 10);
      expect(await profileOf(user.id)).toMatchObject({
        dayStreak: 1,
        streakFreezes: 1,
        longestStreak: 9,
      });
      expect(await freezeRows(user.id)).toHaveLength(0);
    });

    it('leaves the streak, freezes and longest alone on an un-tick', async () => {
      const user = await seed({ dayStreak: 4, streakFreezes: 1, longestStreak: 4, lastActiveDate: daysAgo(2) });
      await apply(user.id, -10);
      expect(await profileOf(user.id)).toMatchObject({
        dayStreak: 4,
        streakFreezes: 1,
        longestStreak: 4,
      });
      expect(await freezeRows(user.id)).toHaveLength(0);
    });

    it('spends the freeze once when two activities arrive together', async () => {
      const user = await seed({ dayStreak: 4, streakFreezes: 2, lastActiveDate: daysAgo(2) });
      await Promise.all([apply(user.id, 10), apply(user.id, 10)]);
      expect(await profileOf(user.id)).toMatchObject({ dayStreak: 5, streakFreezes: 1 });
      expect(await freezeRows(user.id)).toHaveLength(1);
    });

    it('reports the display streak, longest and freezes in the snapshot', async () => {
      const lapsed = await seed({ dayStreak: 8, longestStreak: 12, lastActiveDate: daysAgo(30) });
      expect(await readProgress(lapsed.id)).toMatchObject({
        streakDays: 0,
        longestStreak: 12,
        streakFreezes: 0,
      });
      const held = await seed({ dayStreak: 8, streakFreezes: 1, lastActiveDate: daysAgo(2) });
      expect((await readProgress(held.id)).streakDays).toBe(8);
    });
  });

  it('is what readProgress reports', async () => {
    const user = await createUser();
    await apply(user.id, 1200);
    const snapshot = await readProgress(user.id);
    expect(snapshot.xp).toBe(1200);
    expect(snapshot.level).toBe(3);
  });
});
