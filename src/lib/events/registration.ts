import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockedEvent } from '@/lib/events/lock';
import { spotsLeft } from '@/lib/events/helpers';

const NOT_REGISTERED = 'You are not registered';

export function register(viewerId: string, slug: string) {
  return prisma.$transaction(async (tx) => {
    const event = await lockedEvent(tx, viewerId, slug);
    if (event.startsAt <= new Date()) throw conflict('This event has already started');
    const count = await tx.eventRegistration.count({ where: { eventId: event.id } });
    if (await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId: event.id, userId: viewerId } }, select: { id: true } })) {
      throw conflict('You are already registered');
    }
    if (event.capacity !== null && count >= event.capacity) throw conflict('This event is full');
    await tx.eventRegistration.create({ data: { eventId: event.id, userId: viewerId } });
    return { registered: true, registrationCount: count + 1, spotsLeft: spotsLeft(event.capacity, count + 1) };
  });
}

export function unregister(viewerId: string, slug: string) {
  return prisma.$transaction(async (tx) => {
    // No visibility gate: someone who lost access can still free their seat.
    const seen = await tx.event.findUnique({ where: { slug }, select: { id: true } });
    if (!seen) throw notFound(NOT_REGISTERED);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'event:' + seen.id}))`;
    const event = await tx.event.findUnique({ where: { id: seen.id } });
    if (!event) throw notFound(NOT_REGISTERED);
    const mine = await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId: event.id, userId: viewerId } }, select: { id: true } });
    if (!mine) throw notFound(NOT_REGISTERED);
    if (event.startsAt <= new Date()) throw conflict('This event has already started');
    await tx.eventRegistration.delete({ where: { id: mine.id } });
    const count = await tx.eventRegistration.count({ where: { eventId: event.id } });
    return { registered: false, registrationCount: count, spotsLeft: spotsLeft(event.capacity, count) };
  });
}
