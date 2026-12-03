import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createCourse, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { dayKey, playDay, playDayStart } from '@/lib/play/rules';

describe('GET /api/activity', () => {
  it('sums each IST day from the log, with minutes from the material', async () => {
    const today = dayKey(playDay(new Date()));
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

    expect(body.today).toBe(today);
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

  it('puts a row at IST midnight on the new day and the millisecond before on the old one', async () => {
    const user = await createUser();
    const start = playDayStart(new Date());
    const today = dayKey(playDay(new Date()));
    const yesterday = dayKey(new Date(playDay(new Date()).getTime() - 86_400_000));
    await prisma.activityLog.createMany({
      data: [
        { userId: user.id, action: 'quest.claimed', xpEarned: 1, createdAt: start },
        {
          userId: user.id,
          action: 'quest.claimed',
          xpEarned: 2,
          createdAt: new Date(start.getTime() - 1),
        },
      ],
    });
    signInAs(user);
    const body = await (await GET(getRequest('/api/activity'), NO_PARAMS)).json();
    const xp = (day: string) => body.days.find((d: { day: string }) => d.day === day).xp;
    expect([xp(today), xp(yesterday)]).toEqual([1, 2]);
  });

  it('gives no minutes back for an un-tick whose completion is outside the window', async () => {
    const today = dayKey(playDay(new Date()));
    const user = await createUser();
    const course = await createCourse({ materials: 2 });
    const materialId = course.materials[0].id;
    const ticked = course.materials[1];
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'material.completed',
        xpEarned: 10,
        details: { materialId },
        createdAt: new Date(Date.now() - 60 * 86_400_000),
      },
    });
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'material.completed',
        xpEarned: 10,
        details: { materialId: ticked.id },
      },
    });
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'material.uncompleted',
        xpEarned: -10,
        details: { materialId },
      },
    });

    signInAs(user);
    const body = await (await GET(getRequest('/api/activity'), NO_PARAMS)).json();

    expect(body.days.find((d: { day: string }) => d.day === today)).toMatchObject({
      minutes: ticked.minutes,
      materials: 0,
    });
  });
});
