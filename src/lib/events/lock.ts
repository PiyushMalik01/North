import type { Prisma } from '@prisma/client';

import { notFound } from '@/lib/api/errors';
import { visibleTo } from '@/lib/events/helpers';

/**
 * Take the per-event lock and read the event again under it, so a registration,
 * an edit and a delete of one event run one after another. A 404 when the event
 * is gone or not visible to the viewer (never a 403: existence is not leaked).
 */
export async function lockedEvent(tx: Prisma.TransactionClient, viewerId: string, slug: string, admin = false) {
  const seen = await tx.event.findFirst({ where: { AND: [{ slug }, visibleTo(viewerId, admin)] }, select: { id: true } });
  if (!seen) throw notFound('Event not found');
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'event:' + seen.id}))`;
  const event = await tx.event.findFirst({ where: { AND: [{ id: seen.id }, visibleTo(viewerId, admin)] } });
  if (!event) throw notFound('Event not found');
  return event;
}
