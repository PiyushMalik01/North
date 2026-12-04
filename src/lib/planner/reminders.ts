/**
 * Daily study reminders (Section 9 layer c). For each learner with study
 * blocks planned today and none ticked yet, one inbox reminder, keyed by day
 * so a second cron run the same day adds nothing. In-app only: no email.
 */
import { prisma } from '@/lib/prisma';
import { notify } from '@/lib/notifications/service';
import { dayKey, playDay } from '@/lib/play/rules';
import { formatMinutes } from './life';

export async function sendStudyReminders(now: Date = new Date()): Promise<number> {
  const day = playDay(now);
  const rows = await prisma.studySession.groupBy({
    by: ['userId', 'status'],
    where: { day, user: { status: 'ACTIVE' } },
    _sum: { minutes: true },
    _count: { _all: true },
  });

  const byUser = new Map<string, { planned: number; count: number; done: boolean }>();
  for (const r of rows) {
    const u = byUser.get(r.userId) ?? { planned: 0, count: 0, done: false };
    if (r.status === 'DONE') u.done = true;
    if (r.status === 'PLANNED') {
      u.planned += r._sum.minutes ?? 0;
      u.count += r._count._all;
    }
    byUser.set(r.userId, u);
  }

  let sent = 0;
  for (const [userId, u] of byUser) {
    if (u.done || u.planned === 0) continue;
    const row = await notify(userId, {
      kind: 'REMINDER',
      title: `Today's study: ${formatMinutes(u.planned)}`,
      body: `${u.count} block${u.count === 1 ? '' : 's'} on your timetable today. Tick them off as you go.`,
      link: '/chart/timetable',
      key: `planner:remind:${dayKey(day)}`,
    });
    if (row) sent++;
  }
  return sent;
}
