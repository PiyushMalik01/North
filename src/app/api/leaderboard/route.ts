import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { levelFromXp } from '@/lib/progress/service';

export const dynamic = 'force-dynamic';

const TOP_N = 25;

export interface StandingRow {
  id: string;
  name: string;
  xp: number;
  level: number;
  streak: number;
  rank: number;
  you: boolean;
}

export interface LeaderboardResponse {
  range: 'all-time' | 'this-week';
  standings: StandingRow[];
  /** Present when the viewer is opted in but outside the top N. */
  me: StandingRow | null;
  /** False when the viewer has not opted in, so the UI can offer to. */
  optedIn: boolean;
}

/**
 * Real standings.
 *
 * The board used to rank eight fabricated people from a mock file, splice the
 * viewer's local XP into whichever row matched a hardcoded email, and print
 * "standings are opt-in" underneath. Only users who actually opted in appear.
 */
export const GET = route(async (req: Request) => {
  // Standings carry names, so they are for signed-in users only.
  const viewer = await requireUser();
  const range = new URL(req.url).searchParams.get('range') === 'this-week' ? 'this-week' : 'all-time';

  const viewerProfile = viewer
    ? await prisma.userProfile.findUnique({
        where: { userId: viewer.id },
        select: { leaderboardOptIn: true },
      })
    : null;
  const optedIn = viewerProfile?.leaderboardOptIn ?? false;

  if (range === 'all-time') {
    const rows = await prisma.userProfile.findMany({
      where: { leaderboardOptIn: true },
      orderBy: [{ xp: 'desc' }, { userId: 'asc' }],
      take: TOP_N,
      select: {
        userId: true,
        xp: true,
        dayStreak: true,
        user: { select: { name: true, email: true, status: true } },
      },
    });

    const standings = rows
      .filter((r) => r.user.status === 'ACTIVE')
      .map((r, i) => ({
        id: r.userId,
        name: r.user.name ?? r.user.email.split('@')[0],
        xp: r.xp,
        level: levelFromXp(r.xp),
        streak: r.dayStreak,
        rank: i + 1,
        you: r.userId === viewer?.id,
      }));

    return NextResponse.json<LeaderboardResponse>({
      range,
      standings,
      me: await meRow(viewer?.id ?? null, optedIn, standings),
      optedIn,
    });
  }

  // This week: rank by XP actually earned in the last seven days.
  const since = new Date(Date.now() - 7 * 86_400_000);
  const grouped = await prisma.activityLog.groupBy({
    by: ['userId'],
    where: { createdAt: { gte: since }, xpEarned: { gt: 0 } },
    _sum: { xpEarned: true },
    orderBy: { _sum: { xpEarned: 'desc' } },
    take: TOP_N * 2, // filter for opt-in below, so over-fetch a little
  });

  const profiles = await prisma.userProfile.findMany({
    where: { userId: { in: grouped.map((g) => g.userId) }, leaderboardOptIn: true },
    select: {
      userId: true,
      dayStreak: true,
      user: { select: { name: true, email: true, status: true } },
    },
  });
  const byId = new Map(profiles.map((p) => [p.userId, p]));

  const standings = grouped
    .filter((g) => byId.get(g.userId)?.user.status === 'ACTIVE')
    .slice(0, TOP_N)
    .map((g, i) => {
      const profile = byId.get(g.userId)!;
      const xp = g._sum.xpEarned ?? 0;
      return {
        id: g.userId,
        name: profile.user.name ?? profile.user.email.split('@')[0],
        xp,
        level: levelFromXp(xp),
        streak: profile.dayStreak,
        rank: i + 1,
        you: g.userId === viewer?.id,
      };
    });

  return NextResponse.json<LeaderboardResponse>({
    range,
    standings,
    me: await meRow(viewer?.id ?? null, optedIn, standings),
    optedIn,
  });
});

/** The viewer's own row, when they are opted in but off the visible page. */
async function meRow(
  userId: string | null,
  optedIn: boolean,
  standings: StandingRow[]
): Promise<StandingRow | null> {
  if (!userId || !optedIn || standings.some((s) => s.you)) return null;

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { xp: true, dayStreak: true, user: { select: { name: true, email: true } } },
  });
  if (!profile) return null;

  const ahead = await prisma.userProfile.count({
    where: { leaderboardOptIn: true, xp: { gt: profile.xp } },
  });

  return {
    id: userId,
    name: profile.user.name ?? profile.user.email.split('@')[0],
    xp: profile.xp,
    level: levelFromXp(profile.xp),
    streak: profile.dayStreak,
    rank: ahead + 1,
    you: true,
  };
}
