import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { badRequest, notFound } from '@/lib/api/errors';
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

const encodeCursor = (e: { startsAt: Date; id: string }) => Buffer.from(JSON.stringify([e.startsAt.toISOString(), e.id])).toString('base64url');

function decodeCursor(c: string): { startsAt: Date; id: string } {
  try {
    const [at, id] = JSON.parse(Buffer.from(c, 'base64url').toString('utf8')) as unknown[];
    const startsAt = new Date(String(at));
    if (typeof at === 'string' && typeof id === 'string' && id.length > 0 && id.length <= 64 && !Number.isNaN(startsAt.getTime())) return { startsAt, id };
  } catch {
    // falls through to the 400
  }
  throw badRequest('Invalid cursor');
}

/** Upcoming means not yet ended: the end, or the start when there is no end, is still ahead. */
function scopeWhere(upcoming: boolean, now: Date): Prisma.EventWhereInput {
  return upcoming
    ? { OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: now } }] }
    : { OR: [{ endsAt: { lt: now } }, { endsAt: null, startsAt: { lt: now } }] };
}

export async function listEvents(viewerId: string, q: Partial<ListQuery> = {}, admin = false) {
  const upcoming = (q.scope ?? 'upcoming') === 'upcoming';
  const after = q.cursor ? decodeCursor(q.cursor) : null;
  // Keyset position (startsAt, id): the id breaks ties in the same direction for both scopes.
  const keyset: Prisma.EventWhereInput = after
    ? { OR: [{ startsAt: upcoming ? { gt: after.startsAt } : { lt: after.startsAt } }, { startsAt: after.startsAt, id: { gt: after.id } }] }
    : {};
  const rows = await prisma.event.findMany({
    where: { AND: [visibleTo(viewerId, admin), scopeWhere(upcoming, new Date()), q.kind ? { kind: q.kind } : {}, keyset] },
    orderBy: [{ startsAt: upcoming ? 'asc' : 'desc' }, { id: 'asc' }],
    take: PAGE + 1,
    select: { id: true, ...itemSelect(viewerId) },
  });
  const page = rows.slice(0, PAGE);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the id only feeds the cursor
  return { events: page.map(({ id: _id, ...r }) => toItem(r)), nextCursor: rows.length > PAGE ? encodeCursor(page[page.length - 1]) : null };
}

export async function getEvent(viewerId: string, slug: string, admin = false) {
  const row = await prisma.event.findFirst({ where: { AND: [{ slug }, visibleTo(viewerId, admin)] }, select: itemSelect(viewerId) });
  if (!row) throw notFound('Event not found');
  return toItem(row);
}
