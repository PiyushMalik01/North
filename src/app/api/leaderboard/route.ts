import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { displayStreak, levelFromXp } from '@/lib/progress/service';
import { periodBounds } from '@/lib/quests/rules';

export const dynamic = 'force-dynamic';

const TOP_N = 25;

const shownStreak = (
  p: { dayStreak: number; streakFreezes: number; lastActiveDate: Date | null },
  now: Date
) => displayStreak({ streak: p.dayStreak, freezes: p.streakFreezes, lastActive: p.lastActiveDate }, now);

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
  const now = new Date();
  const range =
    new URL(req.url).searchParams.get('range') === 'this-week' ? 'this-week' : 'all-time';

  const viewerProfile = await prisma.userProfile.findUnique({
    where: { userId: viewer.id },
    select: { leaderboardOptIn: true },
  });
  const optedIn = viewerProfile?.leaderboardOptIn ?? false;

  if (range === 'all-time') {
    const rows = await prisma.userProfile.findMany({
      where: { leaderboardOptIn: true, user: { status: 'ACTIVE' } },
      orderBy: [{ xp: 'desc' }, { userId: 'asc' }],
      take: TOP_N,
      select: {
        userId: true,
        xp: true,
        dayStreak: true,
        streakFreezes: true,
        lastActiveDate: true,
        user: { select: { name: true, email: true } },
      },
    });

    const standings = rows.map((r, i) => ({
      id: r.userId,
      name: r.user.name ?? r.user.email.split('@')[0],
      xp: r.xp,
      level: levelFromXp(r.xp),
      streak: shownStreak(r, now),
      rank: i + 1,
      you: r.userId === viewer.id,
    }));

    return NextResponse.json<LeaderboardResponse>({
      range,
      standings,
      me: await meRow(viewer.id, optedIn, standings, null, now),
      optedIn,
    });
  }

  // This week: rank by XP actually earned since Monday 00:00 IST, the quests' week.
  const since = periodBounds('weekly', now).start as Date;
  const grouped = await prisma.activityLog.groupBy({
    by: ['userId'],
    where: {
      createdAt: { gte: since },
      xpEarned: { gt: 0 },
      user: { status: 'ACTIVE', profile: { leaderboardOptIn: true } },
    },
    _sum: { xpEarned: true },
    orderBy: { _sum: { xpEarned: 'desc' } },
    take: TOP_N,
  });

  const profiles = await prisma.userProfile.findMany({
    where: { userId: { in: grouped.map((g) => g.userId) } },
    select: {
      userId: true,
      dayStreak: true,
      streakFreezes: true,
      lastActiveDate: true,
      user: { select: { name: true, email: true, status: true } },
    },
  });
  const byId = new Map(profiles.map((p) => [p.userId, p]));

  const standings = grouped.map((g, i) => {
    const profile = byId.get(g.userId)!;
    const xp = g._sum.xpEarned ?? 0;
    return {
      id: g.userId,
      name: profile.user.name ?? profile.user.email.split('@')[0],
      xp,
      level: levelFromXp(xp),
      streak: shownStreak(profile, now),
      rank: i + 1,
      you: g.userId === viewer.id,
    };
  });

  return NextResponse.json<LeaderboardResponse>({
    range,
    standings,
    me: await meRow(viewer.id, optedIn, standings, since, now),
    optedIn,
  });
});

/**
 * The viewer's own row, when they are opted in but off the visible page.
 * `since` is the start of the weekly window, or null for all-time, so the row
 * shows the same figure and rank basis as the list it sits under.
 */
async function meRow(
  userId: string,
  optedIn: boolean,
  standings: StandingRow[],
  since: Date | null,
  now: Date
): Promise<StandingRow | null> {
  if (!optedIn || standings.some((s) => s.you)) return null;

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: {
      xp: true,
      dayStreak: true,
      streakFreezes: true,
      lastActiveDate: true,
      user: { select: { name: true, email: true } },
    },
  });
  if (!profile) return null;

  let xp = profile.xp;
  let ahead: number;
  if (since) {
    const window = { createdAt: { gte: since }, xpEarned: { gt: 0 } };
    xp =
      (
        await prisma.activityLog.aggregate({
          where: { userId, ...window },
          _sum: { xpEarned: true },
        })
      )._sum.xpEarned ?? 0;
    const better = await prisma.activityLog.groupBy({
      by: ['userId'],
      where: { ...window, user: { status: 'ACTIVE', profile: { leaderboardOptIn: true } } },
      having: { xpEarned: { _sum: { gt: xp } } },
    });
    // Earned nothing in the window: not ranked, so no row rather than a rank-1 zero.
    if (xp === 0) return null;
    ahead = better.length;
  } else {
    ahead = await prisma.userProfile.count({
      where: { leaderboardOptIn: true, user: { status: 'ACTIVE' }, xp: { gt: xp } },
    });
  }

  return {
    id: userId,
    name: profile.user.name ?? profile.user.email.split('@')[0],
    xp,
    level: levelFromXp(xp),
    streak: shownStreak(profile, now),
    rank: ahead + 1,
    you: true,
  };
}
