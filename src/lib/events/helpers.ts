import type { Prisma } from '@prisma/client';

import { badRequest } from '@/lib/api/errors';

export function eventSlug(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return slug || 'event';
}

export const spotsLeft = (capacity: number | null, registered: number): number | null =>
  capacity === null ? null : Math.max(0, capacity - registered);

/** 400 unless the end is not before the start. */
export function assertTimes(startsAt: Date, endsAt: Date | null | undefined): void {
  if (endsAt && endsAt < startsAt) throw badRequest('The event cannot end before it starts');
}

/** What a viewer may see: public events, their own college's and their communities' (or ones they own). A platform admin sees all. */
export function visibleTo(viewerId: string, admin = false): Prisma.EventWhereInput {
  if (admin) return {};
  return {
    OR: [
      { audience: 'PUBLIC' },
      { audience: 'COLLEGE', college: { members: { some: { userId: viewerId, status: 'ACTIVE' } } } },
      { audience: 'COMMUNITY', community: { OR: [{ ownerId: viewerId }, { members: { some: { userId: viewerId } } }] } },
    ],
  };
}
