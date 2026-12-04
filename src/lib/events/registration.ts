import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockedEvent } from '@/lib/events/lock';
import { spotsLeft } from '@/lib/events/helpers';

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
    const event = await lockedEvent(tx, viewerId, slug);
    const mine = await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId: event.id, userId: viewerId } }, select: { id: true } });
    if (!mine) throw notFound('You are not registered');
    if (event.startsAt <= new Date()) throw conflict('This event has already started');
    await tx.eventRegistration.delete({ where: { id: mine.id } });
    const count = await tx.eventRegistration.count({ where: { eventId: event.id } });
    return { registered: false, registrationCount: count, spotsLeft: spotsLeft(event.capacity, count) };
  });
}
