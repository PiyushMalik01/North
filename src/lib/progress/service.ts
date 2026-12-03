import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  NEUTRAL_ATTRIBUTES,
  levelFromXp,
  rankFromXp,
  xpIntoLevel,
  nextStreak,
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
    select: { xp: true, dayStreak: true, lastActiveDate: true },
  });

  const xpDelta = args.xp ?? 0;
  const xp = Math.max(0, profile.xp + xpDelta);

  await tx.userProfile.update({
    where: { userId },
    data: {
      xp,
      rank: rankFromXp(xp),
      // Taking XP back (an un-tick) is not activity, so it leaves the streak alone.
      ...(xpDelta < 0
        ? {}
        : {
            dayStreak: nextStreak(profile.dayStreak, profile.lastActiveDate, now),
            lastActiveDate: now,
          }),
    },
  });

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
  const [materials, courses, profile] = await Promise.all([
    prisma.userMaterialProgress.findMany({ where: { userId }, select: { materialId: true } }),
    prisma.userCourseProgress.findMany({ where: { userId }, select: { courseId: true } }),
    prisma.userProfile.findUnique({
      where: { userId },
      select: {
        xp: true,
        rank: true,
        dayStreak: true,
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
    streakDays: profile?.dayStreak ?? 0,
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
