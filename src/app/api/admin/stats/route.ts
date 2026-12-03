import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const DAYS = 14;

type DayCount = { day: string; count: number };

/**
 * Real platform statistics.
 *
 * Everything here is a query. The previous overview rendered "8,421 users
 * (+6.2%)" and a fourteen-day chart from a hardcoded array, so the numbers were
 * fiction that moved only when someone edited the file.
 *
 * Metrics with no source are absent rather than invented: there is no session
 * tracking, so there is no "sessions per zone" number to report.
 */
export const GET = route(async () => {
  await requireAdmin();

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const windowStart = new Date(startOfToday.getTime() - (DAYS - 1) * 86_400_000);
  const priorWindowStart = new Date(windowStart.getTime() - DAYS * 86_400_000);

  const [
    totalUsers,
    newThisWindow,
    newPriorWindow,
    activeToday,
    coursesCompleted,
    materialsCompleted,
    posts,
    comments,
    pendingReports,
    signupRows,
    activityRows,
    topActions,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: windowStart } } }),
    prisma.user.count({ where: { createdAt: { gte: priorWindowStart, lt: windowStart } } }),
    prisma.userProfile.count({ where: { lastActiveDate: { gte: startOfToday } } }),
    prisma.userCourseProgress.count(),
    prisma.userMaterialProgress.count(),
    prisma.post.count({ where: { removedAt: null } }),
    prisma.comment.count({ where: { removedAt: null } }),
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.$queryRaw<DayCount[]>`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM "User" WHERE "createdAt" >= ${windowStart} GROUP BY 1`,
    prisma.$queryRaw<DayCount[]>`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day,
        COUNT(DISTINCT "userId")::int AS count
      FROM "ActivityLog" WHERE "createdAt" >= ${windowStart} GROUP BY 1`,
    prisma.activityLog.groupBy({
      by: ['action'],
      where: { createdAt: { gte: windowStart }, action: { not: 'streak.freeze' } },
      _count: { action: true },
      orderBy: { _count: { action: 'desc' } },
      take: 8,
    }),
  ]);

  // Bucket by UTC day so the series always has DAYS points, including zeroes.
  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const days: string[] = Array.from({ length: DAYS }, (_, i) =>
    dayKey(new Date(windowStart.getTime() + i * 86_400_000))
  );

  const signupsByDay = new Map(signupRows.map((r) => [r.day, r.count]));
  // "Active" is distinct users who logged any activity that day.
  const activeByDay = new Map(activityRows.map((r) => [r.day, r.count]));

  const delta = (current: number, prior: number): number | null => {
    if (prior === 0) return null; // no baseline - say so instead of "+100%"
    return Math.round(((current - prior) / prior) * 1000) / 10;
  };

  const recent = await prisma.activityLog.findMany({
    where: { action: { not: 'streak.freeze' } },
    orderBy: { createdAt: 'desc' },
    take: 12,
    select: {
      id: true,
      action: true,
      xpEarned: true,
      createdAt: true,
      details: true,
      user: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({
    windowDays: DAYS,
    kpis: [
      { id: 'users', label: 'total users', value: totalUsers, delta: delta(newThisWindow, newPriorWindow) },
      { id: 'active', label: 'active today', value: activeToday, delta: null },
      { id: 'courses', label: 'courses completed', value: coursesCompleted, delta: null },
      { id: 'posts', label: 'huddle posts', value: posts, delta: null },
    ],
    secondary: { materialsCompleted, comments, pendingReports, newThisWindow },
    activityTrend: days.map((day) => ({
      day,
      signups: signupsByDay.get(day) ?? 0,
      active: activeByDay.get(day) ?? 0,
    })),
    actionBreakdown: topActions.map((a) => ({ action: a.action, count: a._count.action })),
    recentActivity: recent.map((r) => ({
      id: r.id,
      user: r.user.name ?? r.user.email,
      action: r.action,
      xpEarned: r.xpEarned,
      details: r.details,
      at: r.createdAt.toISOString(),
    })),
  });
});
