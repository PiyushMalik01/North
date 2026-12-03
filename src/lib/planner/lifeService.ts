/** The life planner on the server: read the plan, this week's study and the learner's own checkpoints. */
import type { CheckpointHorizon } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { playDay } from '@/lib/play/rules';
import { loadPlan } from '@/lib/recommend/service';
import { addDays, dayString } from './schedule';
import { buildLifePlan, periodStart, type LifePlan, type WeekStudy } from './life';

/** A learner may keep this many checkpoints of their own. */
export const MAX_CHECKPOINTS = 100;

export async function readLifePlan(userId: string, now = new Date()): Promise<LifePlan> {
  const today = playDay(now);
  const weekStart = periodStart('WEEK', today);
  const [plan, user, sessions, checkpoints] = await Promise.all([
    loadPlan(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { year: true } }),
    prisma.studySession.findMany({
      where: { userId, day: { gte: weekStart, lt: addDays(weekStart, 7) } },
      include: { node: { select: { slug: true, name: true } } },
      orderBy: [{ day: 'asc' }, { order: 'asc' }],
    }),
    prisma.lifeCheckpoint.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
  ]);

  const week = new Map<string, WeekStudy>();
  for (const s of sessions) {
    const w = week.get(s.nodeId) ?? {
      nodeId: s.nodeId,
      name: s.node.name,
      slug: s.node.slug,
      planned: 0,
      done: 0,
    };
    w.planned += s.minutes;
    if (s.status === 'DONE') w.done += s.minutes;
    week.set(s.nodeId, w);
  }

  return buildLifePlan({
    plan,
    today,
    yearOfStudy: user?.year ?? null,
    week: [...week.values()],
    checkpoints: checkpoints.map((c) => ({
      id: c.id,
      horizon: c.horizon,
      periodStart: dayString(c.periodStart),
      title: c.title,
      done: c.done,
    })),
  });
}

/** The period start a checkpoint belongs to, from any day inside the period. */
export function normalisePeriod(horizon: CheckpointHorizon, day: string): Date {
  return periodStart(horizon, new Date(`${day}T00:00:00.000Z`));
}
