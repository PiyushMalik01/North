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

/**
 * One calendar day, aggregated.
 *
 * The dashboard reads its weekly XP, time studied and streak from these rows.
 * They are derived from `ActivityLog`, so a new account reads zero rather than
 * a flattering constant, and two screens cannot disagree.
 */
export interface ActivityDay {
  /** `YYYY-MM-DD`, UTC. */
  day: string;
  xp: number;
  /** Summed from the length of the materials completed that day. */
  minutes: number;
  materials: number;
  proves: number;
  quests: number;
}

export interface ActivityResponse {
  /** One entry per UTC day, oldest first. `count` is events logged that day. */
  calendar: { day: string; count: number }[];
  /** Same window as `calendar`, with the per-day totals the dashboard needs. */
  days: ActivityDay[];
  trail: ActivityEntry[];
  totalEvents: number;
}

function windowDays(): string[] {
  const today = new Date();
  const start =
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) -
    (CALENDAR_DAYS - 1) * 86_400_000;
  return Array.from({ length: CALENDAR_DAYS }, (_, i) =>
    new Date(start + i * 86_400_000).toISOString().slice(0, 10)
  );
}

const emptyDay = (day: string): ActivityDay => ({
  day,
  xp: 0,
  minutes: 0,
  materials: 0,
  proves: 0,
  quests: 0,
});

/** Read a string field out of the loosely typed `details` JSON. */
function detailString(details: unknown, key: string): string | null {
  if (typeof details !== 'object' || details === null) return null;
  const value = (details as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
}

/**
 * The signed-in user's own activity, from `ActivityLog`.
 *
 * The streak heatmap and the "trail" list on /halo were a 35-cell array of
 * invented numbers and five fabricated entries ("Passed JavaScript Core prove ·
 * +140 xp — 2h ago") shown identically to every user.
 *
 * Minutes are joined from `Material.minutes` rather than stored on the log
 * row, so the figure stays correct for history written before this endpoint
 * aggregated anything, and stays correct if a material's length is edited.
 */
export const GET = route(async () => {
  const user = await currentUser();
  const days = windowDays();

  if (!user) {
    return NextResponse.json<ActivityResponse>({
      calendar: days.map((day) => ({ day, count: 0 })),
      days: days.map(emptyDay),
      trail: [],
      totalEvents: 0,
    });
  }

  const since = new Date(`${days[0]}T00:00:00.000Z`);

  const [rows, trail, totalEvents] = await Promise.all([
    prisma.activityLog.findMany({
      where: { userId: user.id, createdAt: { gte: since } },
      select: { action: true, xpEarned: true, details: true, createdAt: true },
    }),
    prisma.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: TRAIL_LIMIT,
      select: { id: true, action: true, xpEarned: true, details: true, createdAt: true },
    }),
    prisma.activityLog.count({ where: { userId: user.id } }),
  ]);

  // Look up the length of every material completed in the window, in one query.
  const materialIds = [
    ...new Set(
      rows
        .filter((r) => r.action === 'material.completed')
        .map((r) => detailString(r.details, 'materialId'))
        .filter((id): id is string => id !== null)
    ),
  ];
  const minutesById = new Map<string, number>(
    materialIds.length === 0
      ? []
      : (
          await prisma.material.findMany({
            where: { id: { in: materialIds } },
            select: { id: true, minutes: true },
          })
        ).map((m) => [m.id, m.minutes])
  );

  const byDay = new Map<string, ActivityDay>(days.map((day) => [day, emptyDay(day)]));
  const counts = new Map<string, number>(days.map((day) => [day, 0]));

  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10);
    const day = byDay.get(key);
    if (!day) continue;

    counts.set(key, (counts.get(key) ?? 0) + 1);
    day.xp += row.xpEarned;

    if (row.action === 'material.completed') {
      day.materials += 1;
      const materialId = detailString(row.details, 'materialId');
      day.minutes += (materialId && minutesById.get(materialId)) || 0;
    } else if (row.action === 'material.uncompleted') {
      // Un-ticking gives the minutes back, so the total stays honest.
      day.materials -= 1;
      const materialId = detailString(row.details, 'materialId');
      day.minutes -= (materialId && minutesById.get(materialId)) || 0;
    } else if (row.action.startsWith('assessment.')) {
      day.proves += 1;
    } else if (row.action.startsWith('quest.')) {
      day.quests += 1;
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
    totalEvents,
  });
});
