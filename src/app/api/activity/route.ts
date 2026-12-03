import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { currentUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { dayKey, playDay, playDayStart } from '@/lib/play/rules';

export const dynamic = 'force-dynamic';

/** Five weeks, to match the heatmap grid. */
const CALENDAR_DAYS = 35;
const TRAIL_LIMIT = 20;
const FREEZE = 'streak.freeze';

export interface ActivityEntry {
  id: string;
  action: string;
  xpEarned: number;
  details: unknown;
  at: string;
}

/**
 * One calendar day, aggregated.
 *
 * The dashboard reads its weekly XP, time studied and streak from these rows.
 * They are derived from `ActivityLog`, so a new account reads zero rather than
 * a flattering constant, and two screens cannot disagree.
 */
export interface ActivityDay {
  /** `YYYY-MM-DD`, an IST day (`playDay`). */
  day: string;
  xp: number;
  /** Summed from the length of the materials completed that day. */
  minutes: number;
  materials: number;
  proves: number;
  quests: number;
}

export interface ActivityResponse {
  /** One entry per IST day, oldest first. `count` is events logged that day. */
  calendar: { day: string; count: number }[];
  /** Same window as `calendar`, with the per-day totals the dashboard needs. */
  days: ActivityDay[];
  /** The server's IST day key. The client must not derive "today" from its own clock or zone. */
  today: string;
  trail: ActivityEntry[];
  totalEvents: number;
  /** Quests ever claimed, so the quests badge does not un-earn at a period reset. */
  questsClaimed: number;
  /** IST days a streak freeze covered inside the window. */
  frozen: string[];
}

function windowDays(now: Date): string[] {
  const start = playDay(now).getTime() - (CALENDAR_DAYS - 1) * 86_400_000;
  return Array.from({ length: CALENDAR_DAYS }, (_, i) => dayKey(new Date(start + i * 86_400_000)));
}

const emptyDay = (day: string): ActivityDay => ({
  day,
  xp: 0,
  minutes: 0,
  materials: 0,
  proves: 0,
  quests: 0,
});

/**
 * The signed-in user's own activity, from `ActivityLog`.
 *
 * The streak heatmap and the "trail" list on /halo were a 35-cell array of
 * invented numbers and five fabricated entries ("Passed JavaScript Core prove ·
 * +140 xp - 2h ago") shown identically to every user.
 *
 * Minutes are joined from `Material.minutes` rather than stored on the log
 * row, so the figure stays correct for history written before this endpoint
 * aggregated anything, and stays correct if a material's length is edited.
 */
export const GET = route(async () => {
  const user = await currentUser();
  const now = new Date();
  const days = windowDays(now);
  const today = days[days.length - 1];

  if (!user) {
    return NextResponse.json<ActivityResponse>({
      calendar: days.map((day) => ({ day, count: 0 })),
      days: days.map(emptyDay),
      trail: [],
      today,
      totalEvents: 0,
      questsClaimed: 0,
      frozen: [],
    });
  }

  const since = playDayStart(new Date(`${days[0]}T12:00:00.000Z`));

  // `createdAt` is a UTC timestamp without zone; the 5:30 shift buckets it by IST day.
  // Grouped in the database: a heavy user logs thousands of rows in the window.
  // Minutes are joined from `Material.minutes` for completed materials, and for un-ticked ones only when
  // their completion is also inside the window.
  // A `streak.freeze` row marks a day a freeze covered, never activity, so every count here leaves it out.
  const real = { not: FREEZE };
  const [rows, trail, totalEvents, questsClaimed, freezes] = await Promise.all([
    prisma.$queryRaw<{ day: string; action: string; n: number; xp: number; minutes: number }[]>`
      SELECT to_char(date_trunc('day', l."createdAt" + interval '5 hours 30 minutes'), 'YYYY-MM-DD') AS day, l.action,
        COUNT(*)::int AS n, COALESCE(SUM(l."xpEarned"), 0)::int AS xp,
        COALESCE(SUM(m.minutes), 0)::int AS minutes
      FROM "ActivityLog" l
      LEFT JOIN "Material" m ON m.id = l.details->>'materialId'
        AND (l.action = 'material.completed' OR (l.action = 'material.uncompleted' AND EXISTS (
          SELECT 1 FROM "ActivityLog" c
          WHERE c."userId" = l."userId" AND c.action = 'material.completed'
            AND c.details->>'materialId' = l.details->>'materialId'
            AND c."createdAt" >= ${since})))
      WHERE l."userId" = ${user.id} AND l."createdAt" >= ${since} AND l.action <> ${FREEZE}
      GROUP BY 1, 2`,
    prisma.activityLog.findMany({
      where: { userId: user.id, action: real },
      orderBy: { createdAt: 'desc' },
      take: TRAIL_LIMIT,
      select: { id: true, action: true, xpEarned: true, details: true, createdAt: true },
    }),
    prisma.activityLog.count({ where: { userId: user.id, action: real } }),
    prisma.activityLog.count({ where: { userId: user.id, action: 'quest.claimed' } }),
    prisma.activityLog.findMany({
      where: { userId: user.id, action: FREEZE, createdAt: { gte: since } },
      select: { details: true },
    }),
  ]);

  const byDay = new Map<string, ActivityDay>(days.map((day) => [day, emptyDay(day)]));
  const counts = new Map<string, number>(days.map((day) => [day, 0]));

  for (const row of rows) {
    const day = byDay.get(row.day);
    if (!day) continue;

    counts.set(row.day, (counts.get(row.day) ?? 0) + row.n);
    day.xp += row.xp;

    if (row.action === 'material.completed') {
      day.materials += row.n;
      day.minutes += row.minutes;
    } else if (row.action === 'material.uncompleted') {
      // Un-ticking gives the minutes back, so the total stays honest.
      day.materials -= row.n;
      day.minutes -= row.minutes;
    } else if (row.action.startsWith('assessment.')) {
      day.proves += row.n;
    } else if (row.action.startsWith('quest.')) {
      day.quests += row.n;
    }
  }

  return NextResponse.json<ActivityResponse>({
    calendar: days.map((day) => ({ day, count: counts.get(day) ?? 0 })),
    days: days.map((day) => {
      const d = byDay.get(day)!;
      // Clamp: an un-tick can outnumber ticks inside one window.
      return { ...d, materials: Math.max(0, d.materials), minutes: Math.max(0, d.minutes) };
    }),
    trail: trail.map((t) => ({
      id: t.id,
      action: t.action,
      xpEarned: t.xpEarned,
      details: t.details,
      at: t.createdAt.toISOString(),
    })),
    today,
    totalEvents,
    questsClaimed,
    frozen: freezes
      .map((f) => (f.details as { day?: unknown } | null)?.day)
      .filter((d): d is string => typeof d === 'string' && days.includes(d)),
  });
});
