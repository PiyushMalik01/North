import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { spotsLeft, visibleTo } from '@/lib/events/helpers';
import type { ListQuery } from '@/lib/events/schemas';

const PAGE = 30;

const itemSelect = (viewerId: string) =>
  ({
    slug: true, kind: true, title: true, host: true, blurb: true, tags: true, startsAt: true, endsAt: true,
    location: true, url: true, capacity: true, prize: true, featured: true, audience: true,
    college: { select: { name: true, slug: true } },
    community: { select: { name: true, slug: true } },
    _count: { select: { registrations: true } },
    registrations: { where: { userId: viewerId }, select: { id: true }, take: 1 },
  }) satisfies Prisma.EventSelect;

type Row = Prisma.EventGetPayload<{ select: ReturnType<typeof itemSelect> }>;

export function toItem({ _count, registrations, ...e }: Row) {
  return { ...e, spotsLeft: spotsLeft(e.capacity, _count.registrations), registered: registrations.length > 0, registrationCount: _count.registrations };
}

export async function listEvents(viewerId: string, q: Partial<ListQuery> = {}) {
  const upcoming = (q.scope ?? 'upcoming') === 'upcoming';
  const rows = await prisma.event.findMany({
    where: { AND: [visibleTo(viewerId), { startsAt: upcoming ? { gte: new Date() } : { lt: new Date() } }, q.kind ? { kind: q.kind } : {}] },
    orderBy: [{ startsAt: upcoming ? 'asc' : 'desc' }, { slug: 'asc' }],
    take: PAGE + 1,
    ...(q.cursor ? { cursor: { slug: q.cursor }, skip: 1 } : {}),
    select: itemSelect(viewerId),
  });
  const page = rows.slice(0, PAGE);
  return { events: page.map(toItem), nextCursor: rows.length > PAGE ? page[page.length - 1].slug : null };
}

export async function getEvent(viewerId: string, slug: string, admin = false) {
  const row = await prisma.event.findFirst({ where: { AND: [{ slug }, visibleTo(viewerId, admin)] }, select: itemSelect(viewerId) });
  if (!row) throw notFound('Event not found');
  return toItem(row);
}
