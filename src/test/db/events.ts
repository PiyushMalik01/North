import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

let n = 0;

export const inDays = (d: number) => new Date(Date.now() + d * 86_400_000);

/** An event written straight to the table (so it can start in the past). PUBLIC unless told otherwise. */
export function makeEvent(data: Partial<Prisma.EventUncheckedCreateInput> = {}) {
  n += 1;
  return prisma.event.create({
    data: { slug: `event-${n}-${Date.now()}`, kind: 'WORKSHOP', title: `Event ${n}`, host: 'Host', blurb: 'A test event for everyone', startsAt: inDays(3), ...data },
  });
}

export async function makeCommunity(ownerId: string | null, memberIds: string[] = []) {
  n += 1;
  return prisma.community.create({
    data: { slug: `community-${n}-${Date.now()}`, name: `Community ${n}`, description: 'Test', ownerId, members: { create: memberIds.map((userId) => ({ userId })) } },
  });
}
