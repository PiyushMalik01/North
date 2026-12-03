import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createCourse, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

describe('GET /api/activity', () => {
  it('sums each UTC day from the log, with minutes from the material', async () => {
    const user = await createUser();
    const other = await createUser();
    const course = await createCourse({ materials: 2 });
    const [a, b] = course.materials;
    const minutes = a.minutes + b.minutes;
    const log = (action: string, xpEarned: number, details?: object, userId = user.id) =>
      prisma.activityLog.create({ data: { userId, action, xpEarned, details } });

    await log('material.completed', 10, { materialId: a.id });
    await log('material.completed', 10, { materialId: b.id });
    await log('material.uncompleted', -10, { materialId: b.id });
    await log('assessment.attempted', 40);
    await log('quest.claimed', 25);
    await log('material.completed', 10, { materialId: a.id }, other.id);
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'quest.claimed',
        xpEarned: 99,
        createdAt: new Date(Date.now() - 60 * 86_400_000),
      },
    });

    signInAs(user);
    const body = await (await GET(getRequest('/api/activity'), NO_PARAMS)).json();

    const today = new Date().toISOString().slice(0, 10);
    expect(body.calendar).toHaveLength(35);
    expect(body.calendar.find((d: { day: string }) => d.day === today).count).toBe(5);
    expect(body.days.find((d: { day: string }) => d.day === today)).toEqual({
      day: today,
      xp: 75,
      minutes: minutes - b.minutes,
      materials: 1,
      proves: 1,
      quests: 1,
    });
    expect(body.totalEvents).toBe(6);
  });
});
