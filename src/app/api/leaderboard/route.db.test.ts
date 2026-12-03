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
    await prisma.userProfile.create({ data: { userId: shown.id, xp: 300, leaderboardOptIn: true } });
    await prisma.userProfile.create({ data: { userId: hidden.id, xp: 900, leaderboardOptIn: false } });

    signInAs(hidden);
    const body = await (await get()).json();
    expect(body.optedIn).toBe(false);
    expect(body.standings.map((row: { id: string }) => row.id)).toEqual([shown.id]);
  });
});
