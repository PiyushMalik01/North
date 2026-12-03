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

  it('is what readProgress reports', async () => {
    const user = await createUser();
    await apply(user.id, 1200);
    const snapshot = await readProgress(user.id);
    expect(snapshot.xp).toBe(1200);
    expect(snapshot.level).toBe(3);
  });
});
