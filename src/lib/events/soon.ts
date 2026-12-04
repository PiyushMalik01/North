import { prisma } from '@/lib/prisma';
import { notify } from '@/lib/notifications/service';

const DAY = 24 * 60 * 60 * 1000;
const EVENTS_PER_RUN = 50;
const REGS_PER_EVENT = 500;

/** Registrants of events starting in the next 24 hours get one reminder each (the key makes a rerun a no-op). */
export async function sendEventsSoon(now: Date = new Date()): Promise<number> {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: now, lte: new Date(now.getTime() + DAY) } },
    select: { id: true, title: true },
    orderBy: { startsAt: 'asc' },
    take: EVENTS_PER_RUN,
  });
  let sent = 0;
  for (const e of events) {
    const key = `event:soon:${e.id}`;
    const regs = await prisma.eventRegistration.findMany({
      where: { eventId: e.id, user: { status: 'ACTIVE', notifications: { none: { key } } } },
      select: { userId: true },
      take: REGS_PER_EVENT,
    });
    for (const r of regs) {
      const row = await notify(r.userId, {
        kind: 'EVENT',
        title: `Starting soon: ${e.title}`,
        body: `${e.title} starts within 24 hours. You are registered.`,
        link: '/flare',
        key,
      });
      if (row) sent++;
    }
  }
  return sent;
}
