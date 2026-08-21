import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { currentUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const WEEK = 7;

export interface DashboardResponse {
  streak: {
    current: number;
    /** Active days in each window, and the daily event counts for this week. */
    thisWeekActiveDays: number;
    lastWeekActiveDays: number;
    thisMonthActiveDays: number;
    /** Seven values, Monday-first, normalised 0-100 for the bar chart. */
    weekBars: number[];
  };
  thisWeek: {
    xpEarned: number;
    coursesCompleted: number;
    materialsCompleted: number;
    /** Cumulative XP by day across the week, for the sparkline. */
    xpByDay: { day: string; xp: number }[];
  };
  library: {
    coursesCompleted: number;
    coursesTotal: number;
    topicsTotal: number;
    materialsCompleted: number;
    /** Sum of `Material.minutes` for everything completed. Planned duration,
     *  not measured time — the platform tracks no session timers. */
    minutesOfMaterial: number;
    coursesInProgress: number;
  };
  flock: {
    communities: number;
    /** Distinct people who share a community or a thread with this user. */
    peers: number;
    /** Initials of a few of them, for the avatar stack. Real people, not
     *  the decorative ['A','R','M'] the rail used to draw. */
    peerInitials: string[];
    unreadThreads: number;
  };
  nextUp: { courseId: string; title: string; remaining: number } | null;
}

const EMPTY: DashboardResponse = {
  streak: {
    current: 0,
    thisWeekActiveDays: 0,
    lastWeekActiveDays: 0,
    thisMonthActiveDays: 0,
    weekBars: Array(WEEK).fill(0),
  },
  thisWeek: { xpEarned: 0, coursesCompleted: 0, materialsCompleted: 0, xpByDay: [] },
  library: {
    coursesCompleted: 0,
    coursesTotal: 0,
    topicsTotal: 0,
    materialsCompleted: 0,
    minutesOfMaterial: 0,
    coursesInProgress: 0,
  },
  flock: { communities: 0, peers: 0, peerInitials: [], unreadThreads: 0 },
  nextUp: null,
};

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** A handful of real peer initials for the dashboard avatar stack. */
async function peerInitials(ids: Set<string>): Promise<string[]> {
  if (ids.size === 0) return [];
  const people = await prisma.user.findMany({
    where: { id: { in: [...ids].slice(0, 12) }, status: 'ACTIVE' },
    select: { name: true, email: true },
    take: 3,
  });
  return people.map((p) => (p.name?.trim()?.[0] ?? p.email[0]).toUpperCase());
}

/**
 * Everything the nest dashboard shows.
 *
 * Every tile on that page was a literal: a hardcoded "7-day streak", "540 xp /
 * 4 proofs / 3 dives", "12 proven / 25 total", "03:45h in dive", a fixed bezier
 * path for the week chart, and "274 in your flock". This is where those numbers
 * come from now, and anything the platform does not actually measure is absent
 * rather than invented.
 */
export const GET = route(async () => {
  const user = await currentUser();
  if (!user) return NextResponse.json(EMPTY);

  const today = startOfUtcDay(new Date());
  const weekStart = new Date(today.getTime() - (WEEK - 1) * 86_400_000);
  const lastWeekStart = new Date(weekStart.getTime() - WEEK * 86_400_000);
  const monthStart = new Date(today.getTime() - 29 * 86_400_000);

  const [profile, monthActivity, completedCourses, completedMaterials, catalogue, memberships, threads] =
    await Promise.all([
      prisma.userProfile.findUnique({
        where: { userId: user.id },
        select: { dayStreak: true },
      }),
      prisma.activityLog.findMany({
        where: { userId: user.id, createdAt: { gte: monthStart } },
        select: { createdAt: true, xpEarned: true, action: true },
      }),
      prisma.userCourseProgress.findMany({
        where: { userId: user.id },
        select: { courseId: true, completedAt: true },
      }),
      prisma.userMaterialProgress.findMany({
        where: { userId: user.id },
        select: { completedAt: true, material: { select: { minutes: true, courseId: true } } },
      }),
      Promise.all([
        prisma.course.count(),
        prisma.topic.count(),
        prisma.course.findMany({
          select: { id: true, title: true, _count: { select: { materials: true } } },
        }),
      ]),
      prisma.membership.findMany({
        where: { userId: user.id },
        select: { communityId: true },
      }),
      prisma.threadParticipant.findMany({
        where: { userId: user.id },
        select: {
          threadId: true,
          lastReadMessageId: true,
          thread: {
            select: {
              participants: { select: { userId: true } },
              messages: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 1 },
            },
          },
        },
      }),
    ]);

  const [coursesTotal, topicsTotal, courses] = catalogue;

  // ── streak windows ────────────────────────────────────────────────────────
  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const activeDays = new Set(monthActivity.map((a) => dayKey(a.createdAt)));

  const weekDayKeys = Array.from({ length: WEEK }, (_, i) =>
    dayKey(new Date(weekStart.getTime() + i * 86_400_000))
  );
  const lastWeekKeys = Array.from({ length: WEEK }, (_, i) =>
    dayKey(new Date(lastWeekStart.getTime() + i * 86_400_000))
  );

  const eventsByDay = new Map<string, number>();
  const xpByDayMap = new Map<string, number>();
  for (const a of monthActivity) {
    const key = dayKey(a.createdAt);
    eventsByDay.set(key, (eventsByDay.get(key) ?? 0) + 1);
    if (a.xpEarned > 0) xpByDayMap.set(key, (xpByDayMap.get(key) ?? 0) + a.xpEarned);
  }

  const weekCounts = weekDayKeys.map((k) => eventsByDay.get(k) ?? 0);
  const peak = Math.max(...weekCounts, 1);
  const weekBars = weekCounts.map((c) => Math.round((c / peak) * 100));

  // ── this week ─────────────────────────────────────────────────────────────
  const inWeek = (d: Date) => d >= weekStart;
  const xpEarned = monthActivity
    .filter((a) => inWeek(a.createdAt) && a.xpEarned > 0)
    .reduce((sum, a) => sum + a.xpEarned, 0);

  // ── library ───────────────────────────────────────────────────────────────
  const minutesOfMaterial = completedMaterials.reduce((sum, m) => sum + m.material.minutes, 0);
  const doneCourseIds = new Set(completedCourses.map((c) => c.courseId));
  const materialsByCourse = new Map<string, number>();
  for (const m of completedMaterials) {
    const id = m.material.courseId;
    materialsByCourse.set(id, (materialsByCourse.get(id) ?? 0) + 1);
  }
  const inProgress = courses.filter(
    (c) =>
      !doneCourseIds.has(c.id) &&
      (materialsByCourse.get(c.id) ?? 0) > 0 &&
      c._count.materials > 0
  );

  // The course closest to finished is the most useful thing to point at.
  const nextUp =
    inProgress
      .map((c) => ({
        courseId: c.id,
        title: c.title,
        remaining: c._count.materials - (materialsByCourse.get(c.id) ?? 0),
      }))
      .sort((a, b) => a.remaining - b.remaining)[0] ?? null;

  // ── flock ─────────────────────────────────────────────────────────────────
  const communityIds = memberships.map((m) => m.communityId);
  const peerIds = new Set<string>();
  if (communityIds.length > 0) {
    const co = await prisma.membership.findMany({
      where: { communityId: { in: communityIds }, userId: { not: user.id } },
      select: { userId: true },
      distinct: ['userId'],
    });
    for (const m of co) peerIds.add(m.userId);
  }
  let unreadThreads = 0;
  for (const t of threads) {
    for (const p of t.thread.participants) {
      if (p.userId !== user.id) peerIds.add(p.userId);
    }
    const last = t.thread.messages[0];
    if (last && last.senderId !== user.id && t.lastReadMessageId !== last.id) unreadThreads += 1;
  }

  return NextResponse.json<DashboardResponse>({
    streak: {
      current: profile?.dayStreak ?? 0,
      thisWeekActiveDays: weekDayKeys.filter((k) => activeDays.has(k)).length,
      lastWeekActiveDays: lastWeekKeys.filter((k) => activeDays.has(k)).length,
      thisMonthActiveDays: activeDays.size,
      weekBars,
    },
    thisWeek: {
      xpEarned,
      coursesCompleted: completedCourses.filter((c) => inWeek(c.completedAt)).length,
      materialsCompleted: completedMaterials.filter((m) => inWeek(m.completedAt)).length,
      xpByDay: weekDayKeys.map((day) => ({ day, xp: xpByDayMap.get(day) ?? 0 })),
    },
    library: {
      coursesCompleted: completedCourses.length,
      coursesTotal,
      topicsTotal,
      materialsCompleted: completedMaterials.length,
      minutesOfMaterial,
      coursesInProgress: inProgress.length,
    },
    flock: {
      communities: memberships.length,
      peers: peerIds.size,
      peerInitials: await peerInitials(peerIds),
      unreadThreads,
    },
    nextUp,
  });
});
