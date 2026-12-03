import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { refreshAttributes } from '@/lib/progress/attributes';
import {
  NEUTRAL_ATTRIBUTES,
  levelFromXp,
  rankFromXp,
  xpIntoLevel,
  advanceStreak,
  displayStreak,
  type ProgressSnapshot,
} from '@/lib/progress/shared';

/**
 * Server-side progress writes.
 *
 * This is the one place XP is decided. Every amount is read from the database
 * (`Course.xp`) or from a constant here. The client used to send the amount
 * with the request, which meant any signed-in user could award themselves an
 * arbitrary number of points.
 *
 * The pure maths lives in `./shared` so the browser bundle does not pull in
 * Prisma and the `pg` driver.
 */

export * from '@/lib/progress/shared';

type Tx = Prisma.TransactionClient | PrismaClient;

/** XP for finishing a single piece of material. Course XP is the real reward;
 *  this is the small nudge for making progress inside one. */
export const MATERIAL_XP = 10;

/** XP for a correct first answer to a lesson checkpoint. Paid again only if an
 *  admin changes the question, which clears the stored answers. */
export const CHECKPOINT_XP = 2;

/** XP for explaining a lesson and saying "I got it", paid once per lesson. */
export const EXPLAIN_XP = 2;

export async function ensureProfile(tx: Tx, userId: string): Promise<void> {
  // Lock first, insert second, on every path: the other order can deadlock.
  await lockUser(tx, userId);
  await tx.userProfile.createMany({ data: [{ userId }], skipDuplicates: true });
}

/**
 * Hold this learner's writes in a queue for the length of the transaction.
 * Must be called on a transaction client: the lock is released when it ends.
 */
export async function lockUser(tx: Tx, userId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`skills:${userId}`}))`;
}

/**
 * Apply an XP delta, refresh the derived rank, and advance the day streak
 * (unless the delta is negative).
 * XP is floored at zero in the same statement that writes it, so it can never
 * be observed negative.
 */
export async function applyActivity(
  tx: Tx,
  userId: string,
  args: { action: string; xp?: number; details?: Prisma.InputJsonValue }
): Promise<void> {
  await lockUser(tx, userId);
  const now = new Date();
  const profile = await tx.userProfile.findUniqueOrThrow({
    where: { userId },
    select: {
      xp: true,
      dayStreak: true,
      streakFreezes: true,
      longestStreak: true,
      lastActiveDate: true,
    },
  });

  const xpDelta = args.xp ?? 0;
  const xp = Math.max(0, profile.xp + xpDelta);

  // Taking XP back (an un-tick) is not activity, so it leaves the streak alone.
  const streak =
    xpDelta < 0
      ? null
      : advanceStreak(
          {
            streak: profile.dayStreak,
            freezes: profile.streakFreezes,
            longest: profile.longestStreak,
            lastActive: profile.lastActiveDate,
          },
          now
        );

  await tx.userProfile.update({
    where: { userId },
    data: {
      xp,
      rank: rankFromXp(xp),
      ...(streak
        ? {
            dayStreak: streak.streak,
            streakFreezes: streak.freezes,
            longestStreak: streak.longest,
            lastActiveDate: now,
          }
        : {}),
    },
  });

  // Under the learner lock, so a day is spent once: the next call sees lastActiveDate = now.
  if (streak?.frozenDays.length) {
    await tx.activityLog.createMany({
      data: streak.frozenDays.map((day) => ({
        userId,
        action: 'streak.freeze',
        xpEarned: 0,
        details: { day },
      })),
    });
  }

  await tx.activityLog.create({
    data: {
      userId,
      action: args.action,
      xpEarned: xpDelta,
      ...(args.details !== undefined ? { details: args.details } : {}),
    },
  });
}

export async function readProgress(userId: string): Promise<ProgressSnapshot> {
  await refreshAttributes(userId, new Date());
  const [materials, courses, profile] = await Promise.all([
    prisma.userMaterialProgress.findMany({ where: { userId }, select: { materialId: true } }),
    prisma.userCourseProgress.findMany({ where: { userId }, select: { courseId: true } }),
    prisma.userProfile.findUnique({
      where: { userId },
      select: {
        xp: true,
        rank: true,
        dayStreak: true,
        streakFreezes: true,
        longestStreak: true,
        lastActiveDate: true,
        goal: true,
        onboardingCompleted: true,
        depth: true,
        execution: true,
        consistency: true,
        collaboration: true,
        clarity: true,
      },
    }),
  ]);

  const xp = profile?.xp ?? 0;
  return {
    xp,
    level: levelFromXp(xp),
    xpIntoLevel: xpIntoLevel(xp),
    rank: profile?.rank ?? rankFromXp(xp),
    streakDays: profile
      ? displayStreak(
          { streak: profile.dayStreak, freezes: profile.streakFreezes, lastActive: profile.lastActiveDate },
          new Date()
        )
      : 0,
    longestStreak: profile?.longestStreak ?? 0,
    streakFreezes: profile?.streakFreezes ?? 0,
    goal: profile?.goal ?? null,
    onboardingCompleted: profile?.onboardingCompleted ?? false,
    attributes: profile
      ? {
          depth: profile.depth,
          execution: profile.execution,
          consistency: profile.consistency,
          collaboration: profile.collaboration,
          clarity: profile.clarity,
        }
      : { ...NEUTRAL_ATTRIBUTES },
    completedMaterialIds: materials.map((m) => m.materialId),
    completedCourseIds: courses.map((c) => c.courseId),
  };
}
