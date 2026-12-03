import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { periodBounds } from '@/lib/quests/rules';

const get = () => GET(getRequest('/api/leaderboard'), NO_PARAMS);

describe('GET /api/leaderboard', () => {
  it('needs a session', async () => {
    expect((await get()).status).toBe(401);
  });

  it('lists only people who opted in', async () => {
    const shown = await createUser();
    const hidden = await createUser();
    await prisma.userProfile.create({
      data: { userId: shown.id, xp: 300, leaderboardOptIn: true },
    });
    await prisma.userProfile.create({
      data: { userId: hidden.id, xp: 900, leaderboardOptIn: false },
    });

    signInAs(hidden);
    const body = await (await get()).json();
    expect(body.optedIn).toBe(false);
    expect(body.standings.map((row: { id: string }) => row.id)).toEqual([shown.id]);
  });

  it('ranks the display streak: a lapsed one reads 0, a covered one is held', async () => {
    const lapsed = await createUser();
    const covered = await createUser();
    const day = 86_400_000;
    await prisma.userProfile.create({
      data: { userId: lapsed.id, xp: 500, leaderboardOptIn: true, dayStreak: 9, lastActiveDate: new Date(Date.now() - 30 * day) },
    });
    await prisma.userProfile.create({
      data: { userId: covered.id, xp: 400, leaderboardOptIn: true, dayStreak: 6, streakFreezes: 1, lastActiveDate: new Date(Date.now() - 2 * day) },
    });
    signInAs(lapsed);
    const body = await (await get()).json();
    const streak = (id: string) => body.standings.find((r: { id: string }) => r.id === id).streak;
    expect([streak(lapsed.id), streak(covered.id)]).toEqual([0, 6]);
  });

  it('leaves suspended accounts off the board and out of the rank', async () => {
    const shown = await createUser();
    const suspended = await createUser();
    await prisma.user.update({ where: { id: suspended.id }, data: { status: 'SUSPENDED' } });
    await prisma.userProfile.create({
      data: { userId: shown.id, xp: 300, leaderboardOptIn: true },
    });
    await prisma.userProfile.create({
      data: { userId: suspended.id, xp: 900, leaderboardOptIn: true },
    });

    signInAs(shown);
    const body = await (await get()).json();
    expect(body.standings.map((row: { id: string; rank: number }) => [row.id, row.rank])).toEqual([
      [shown.id, 1],
    ]);
  });

  it('keeps opted-in people on the weekly board when others earn more', async () => {
    const shown = await createUser();
    await prisma.userProfile.create({ data: { userId: shown.id, leaderboardOptIn: true } });
    await prisma.activityLog.create({ data: { userId: shown.id, action: 't', xpEarned: 5 } });
    for (let i = 0; i < 26; i++) {
      const hidden = await createUser();
      await prisma.userProfile.create({ data: { userId: hidden.id } });
      await prisma.activityLog.create({ data: { userId: hidden.id, action: 't', xpEarned: 500 } });
    }

    signInAs(shown);
    const res = await GET(getRequest('/api/leaderboard?range=this-week'), NO_PARAMS);
    const body = await res.json();
    expect(body.standings.map((row: { id: string }) => row.id)).toEqual([shown.id]);
  });

  it('shows the viewer own weekly xp and weekly rank below the page, from Monday IST', async () => {
    const viewer = await createUser();
    await prisma.userProfile.create({
      data: { userId: viewer.id, leaderboardOptIn: true, xp: 9999 },
    });
    const weekStart = periodBounds('weekly', new Date()).start as Date;
    await prisma.activityLog.createMany({
      data: [
        { userId: viewer.id, action: 't', xpEarned: 5 },
        // Just before Monday 00:00 IST: not this week.
        {
          userId: viewer.id,
          action: 't',
          xpEarned: 400,
          createdAt: new Date(weekStart.getTime() - 1),
        },
      ],
    });
    for (let i = 0; i < 25; i++) {
      const other = await createUser();
      await prisma.userProfile.create({ data: { userId: other.id, leaderboardOptIn: true } });
      await prisma.activityLog.create({ data: { userId: other.id, action: 't', xpEarned: 100 } });
    }

    signInAs(viewer);
    const body = await (
      await GET(getRequest('/api/leaderboard?range=this-week'), NO_PARAMS)
    ).json();
    expect(body.standings).toHaveLength(25);
    expect(body.me).toMatchObject({ id: viewer.id, xp: 5, rank: 26, you: true });
  });

  it('puts literal instants in the right IST week and gives a zero-xp viewer no row', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T10:00:00Z') });
    try {
      const viewer = await createUser();
      await prisma.userProfile.create({ data: { userId: viewer.id, leaderboardOptIn: true } });
      const log = (userId: string, xpEarned: number, at: string) =>
        prisma.activityLog.create({
          data: { userId, action: 't', xpEarned, createdAt: new Date(at) },
        });
      // Sunday 23:59:59 IST is last week; Monday 00:00:00 IST is this week.
      await log(viewer.id, 400, '2026-12-06T18:29:59Z');
      for (let i = 0; i < 25; i++) {
        const other = await createUser();
        await prisma.userProfile.create({ data: { userId: other.id, leaderboardOptIn: true } });
        await log(other.id, 100, '2026-12-08T10:00:00Z');
      }
      signInAs(viewer);
      const url = '/api/leaderboard?range=this-week';
      expect((await (await GET(getRequest(url), NO_PARAMS)).json()).me).toBeNull();

      await log(viewer.id, 5, '2026-12-06T18:30:00Z');
      const body = await (await GET(getRequest(url), NO_PARAMS)).json();
      expect(body.me).toMatchObject({ id: viewer.id, xp: 5, rank: 26 });
    } finally {
      vi.useRealTimers();
    }
  });
});
