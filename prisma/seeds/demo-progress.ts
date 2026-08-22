import type { PrismaClient } from '@prisma/client';
import { rankFromXp } from '../../src/lib/progress/shared';
import { log } from './context';

/**
 * Learner progress for the demo accounts.
 *
 * Demo *content*, so it only runs behind SEED_DEMO_CONTENT, exactly like the
 * huddle conversation. Nothing here is invented at read time: every figure the
 * dashboard shows is derived from rows written here, so the screens stay honest
 * about where their numbers come from.
 *
 * Idempotent. Progress rows are upserted, XP is computed from the courses that
 * are actually complete rather than incremented, and the activity log uses
 * deterministic ids so a re-run overwrites instead of appending.
 */

/** How much of each course a learner has finished, in order of the catalog. */
interface Plan {
  email: string;
  /** Courses completed end to end. */
  finish: number;
  /** Materials completed in the next course after those. */
  partial: number;
  streak: number;
  optIn: boolean;
  goal?: string;
  interests?: string[];
  attributes?: {
    depth: number;
    execution: number;
    consistency: number;
    collaboration: number;
    clarity: number;
  };
}

const PLANS: Plan[] = [
  {
    email: 'piyush@north.dev',
    finish: 2,
    partial: 3,
    streak: 6,
    optIn: true,
    goal: 'Ship an AI product and land a backend internship',
    interests: ['ai-engineering', 'backend', 'systems'],
    attributes: { depth: 72, execution: 81, consistency: 64, collaboration: 58, clarity: 69 },
  },
  { email: 'aanya@north.dev', finish: 3, partial: 1, streak: 11, optIn: true },
  { email: 'rohan@north.dev', finish: 1, partial: 4, streak: 3, optIn: true },
  { email: 'meera@north.dev', finish: 2, partial: 0, streak: 8, optIn: true },
  // Left opted out on purpose: the leaderboard claims to be opt-in, and the
  // demo should be able to show that it really is.
  { email: 'kabir@north.dev', finish: 1, partial: 2, streak: 2, optIn: false },
  // The admin account is not a learner. Listing it with nothing finished also
  // clears the stray progress earlier seeds left behind, so the admin's own
  // dashboard does not claim XP it never earned.
  { email: 'admin@north.dev', finish: 0, partial: 0, streak: 0, optIn: false },
];

const DAY = 24 * 60 * 60 * 1000;

export async function seedDemoProgress(prisma: PrismaClient, demo: boolean): Promise<void> {
  if (!demo) {
    log('✓ demo progress skipped (set SEED_DEMO_CONTENT=true to include it)');
    return;
  }

  const courses = await prisma.course.findMany({
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      xp: true,
      title: true,
      materials: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: { id: true } },
    },
  });

  if (courses.length === 0) {
    log('✓ demo progress skipped (no courses in the database yet)');
    return;
  }

  const now = new Date();
  let touched = 0;

  for (const plan of PLANS) {
    const user = await prisma.user.findUnique({
      where: { email: plan.email },
      select: { id: true },
    });
    if (!user) continue;

    const finished = courses.slice(0, plan.finish);
    const inProgress = courses[plan.finish];
    const partialMaterials = inProgress ? inProgress.materials.slice(0, plan.partial) : [];

    const materialIds = [...finished.flatMap((c) => c.materials.map((m) => m.id))];
    for (const m of partialMaterials) materialIds.push(m.id);

    // Spread completions backwards across the streak so the activity chart has
    // a real shape instead of one spike.
    const span = Math.max(plan.streak, 1);
    for (const [i, materialId] of materialIds.entries()) {
      const completedAt = new Date(now.getTime() - ((materialIds.length - i) % span) * DAY);
      await prisma.userMaterialProgress.upsert({
        where: { userId_materialId: { userId: user.id, materialId } },
        update: { completedAt },
        create: { userId: user.id, materialId, completedAt },
      });
    }

    // Reconcile: an account that was seeded with a different plan earlier still
    // carries those rows, and a profile showing three completed courses beside
    // the XP for two is exactly the kind of dishonest number this project has
    // been pulling out. Scoped to the demo accounts and to this seed's own
    // activity rows.
    await prisma.userMaterialProgress.deleteMany({
      where: { userId: user.id, materialId: { notIn: materialIds } },
    });
    await prisma.userCourseProgress.deleteMany({
      where: { userId: user.id, courseId: { notIn: finished.map((c) => c.id) } },
    });

    for (const [i, course] of finished.entries()) {
      const completedAt = new Date(now.getTime() - (finished.length - i) * 2 * DAY);
      await prisma.userCourseProgress.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        update: { completedAt },
        create: { userId: user.id, courseId: course.id, completedAt },
      });
    }

    // XP is the sum of what was actually completed, never a literal.
    const xp = finished.reduce((sum, c) => sum + c.xp, 0);

    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
    await prisma.userProfile.update({
      where: { userId: user.id },
      data: {
        xp,
        rank: rankFromXp(xp),
        dayStreak: plan.streak,
        lastActiveDate: now,
        onboardingCompleted: true,
        leaderboardOptIn: plan.optIn,
        ...(plan.goal ? { goal: plan.goal } : {}),
        ...(plan.interests ? { interests: plan.interests } : {}),
        ...(plan.attributes ?? {}),
      },
    });

    // Deterministic ids: a re-run rewrites these rows instead of stacking up a
    // duplicate history every time the seed is invoked.
    const entries = [
      ...finished.map((c, i) => ({
        suffix: `course-${c.id}`,
        action: 'course.completed',
        xpEarned: c.xp,
        details: { courseId: c.id, title: c.title },
        at: new Date(now.getTime() - (finished.length - i) * 2 * DAY),
      })),
      ...partialMaterials.map((m, i) => ({
        suffix: `material-${m.id}`,
        action: 'material.completed',
        xpEarned: 0,
        details: { materialId: m.id, courseId: inProgress?.id ?? null },
        at: new Date(now.getTime() - i * DAY),
      })),
    ];

    for (const e of entries) {
      const id = `demo-${user.id}-${e.suffix}`;
      await prisma.activityLog.upsert({
        where: { id },
        update: { action: e.action, xpEarned: e.xpEarned, details: e.details, createdAt: e.at },
        create: {
          id,
          userId: user.id,
          action: e.action,
          xpEarned: e.xpEarned,
          details: e.details,
          createdAt: e.at,
        },
      });
    }

    await prisma.activityLog.deleteMany({
      where: { userId: user.id, id: { notIn: entries.map((e) => `demo-${user.id}-${e.suffix}`) } },
    });

    touched += 1;
  }

  log(`✓ demo progress for ${touched} accounts`);
}
