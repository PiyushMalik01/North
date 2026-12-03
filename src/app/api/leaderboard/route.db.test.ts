import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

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
});
