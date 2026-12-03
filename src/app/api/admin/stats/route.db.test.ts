import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

describe('GET /api/admin/stats', () => {
  it('counts signups and distinct active users per UTC day', async () => {
    const admin = await createUser('ADMIN');
    const other = await createUser();
    const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000);
    await prisma.user.update({ where: { id: other.id }, data: { createdAt: twoDaysAgo } });
    for (const userId of [admin.id, admin.id, other.id]) {
      await prisma.activityLog.create({ data: { userId, action: 't', createdAt: twoDaysAgo } });
    }

    signInAs(admin);
    const body = await (await GET(getRequest('/api/admin/stats'), NO_PARAMS)).json();

    expect(body.activityTrend).toHaveLength(14);
    const key = twoDaysAgo.toISOString().slice(0, 10);
    expect(body.activityTrend.find((p: { day: string }) => p.day === key)).toEqual({
      day: key,
      signups: 1,
      active: 2,
    });
    const today = new Date().toISOString().slice(0, 10);
    expect(body.activityTrend.find((p: { day: string }) => p.day === today)).toEqual({
      day: today,
      signups: 1,
      active: 0,
    });
  });
});
