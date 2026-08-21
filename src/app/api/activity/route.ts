import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { currentUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

/** Five weeks, to match the heatmap grid. */
const CALENDAR_DAYS = 35;
const TRAIL_LIMIT = 20;

export interface ActivityEntry {
  id: string;
  action: string;
  xpEarned: number;
  details: unknown;
  at: string;
}

export interface ActivityResponse {
  /** One entry per UTC day, oldest first. `count` is events logged that day. */
  calendar: { day: string; count: number }[];
  trail: ActivityEntry[];
  totalEvents: number;
}

const EMPTY_CALENDAR = (): { day: string; count: number }[] => {
  const today = new Date();
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) -
    (CALENDAR_DAYS - 1) * 86_400_000;
  return Array.from({ length: CALENDAR_DAYS }, (_, i) => ({
    day: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    count: 0,
  }));
};

/**
 * The signed-in user's own activity, from `ActivityLog`.
 *
 * The streak heatmap and the "trail" list on /halo were a 35-cell array of
 * invented numbers and five fabricated entries ("Passed JavaScript Core prove ·
 * +140 xp — 2h ago") shown identically to every user.
 */
export const GET = route(async () => {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json<ActivityResponse>({
      calendar: EMPTY_CALENDAR(),
      trail: [],
      totalEvents: 0,
    });
  }

  const calendar = EMPTY_CALENDAR();
  const since = new Date(`${calendar[0].day}T00:00:00.000Z`);

  const [rows, trail, totalEvents] = await Promise.all([
    prisma.activityLog.findMany({
      where: { userId: user.id, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    prisma.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: TRAIL_LIMIT,
      select: { id: true, action: true, xpEarned: true, details: true, createdAt: true },
    }),
    prisma.activityLog.count({ where: { userId: user.id } }),
  ]);

  const byDay = new Map(calendar.map((c) => [c.day, 0]));
  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10);
    if (byDay.has(key)) byDay.set(key, byDay.get(key)! + 1);
  }

  return NextResponse.json<ActivityResponse>({
    calendar: calendar.map((c) => ({ day: c.day, count: byDay.get(c.day) ?? 0 })),
    trail: trail.map((t) => ({
      id: t.id,
      action: t.action,
      xpEarned: t.xpEarned,
      details: t.details,
      at: t.createdAt.toISOString(),
    })),
    totalEvents,
  });
});
