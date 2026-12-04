import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { CommunityDTO } from '@/lib/huddle/types';
import { escapeLike } from '@/lib/huddle/schemas';
import { findableCommunity, verifiedCollegeId } from '@/lib/huddle/access';

const MAX_ROWS = 50;

/** What every community DTO reads, for one caller. */
export function communityInclude(userId: string) {
  return {
    _count: { select: { members: true, posts: { where: { removedAt: null } } } },
    members: { where: { userId }, select: { id: true } },
    collegeRef: { select: { name: true } },
  } satisfies Prisma.CommunityInclude;
}

type Row = Prisma.CommunityGetPayload<{ include: ReturnType<typeof communityInclude> }>;

export function toCommunityDTO(c: Row, userId: string): CommunityDTO {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    college: c.college,
    owned: c.ownerId === userId,
    memberCount: c._count.members,
    postCount: c._count.posts,
    joined: c.members.length > 0,
    visibility: c.visibility,
    collegeName: c.collegeRef?.name ?? null,
  };
}

/**
 * Communities for the rail: the caller's own first, then the biggest, then by
 * name. `q` matches name or description, ignoring case. Private communities
 * appear only to members, college ones to that college's verified members,
 * archived ones to nobody.
 *
 * shortcut: sorts every match in memory and returns at most 50 rows, with no
 * paging, fine while communities number in the hundreds; move the ordering into
 * SQL and add a cursor before they reach the thousands.
 */
export async function listCommunities(userId: string, q?: string): Promise<CommunityDTO[]> {
  const term = q && escapeLike(q);
  const collegeId = await verifiedCollegeId(userId);
  const rows = await prisma.community.findMany({
    where: {
      AND: [
        findableCommunity(userId, collegeId),
        term
          ? {
              OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { description: { contains: term, mode: 'insensitive' } },
              ],
            }
          : {},
      ],
    },
    include: communityInclude(userId),
  });

  return rows
    .map((c) => toCommunityDTO(c, userId))
    .sort(
      (a, b) =>
        Number(b.joined) - Number(a.joined) ||
        b.memberCount - a.memberCount ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id)
    )
    .slice(0, MAX_ROWS);
}
