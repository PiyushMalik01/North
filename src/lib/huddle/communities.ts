import { prisma } from '@/lib/prisma';
import type { CommunityDTO } from '@/lib/huddle/types';

const MAX_ROWS = 50;

/**
 * Communities for the rail: the caller's own first, then the biggest, then by
 * name. `q` matches name or description, ignoring case.
 *
 * shortcut: sorts every match in memory and returns at most 50 rows, with no
 * paging, fine while communities number in the hundreds; move the ordering into
 * SQL and add a cursor before they reach the thousands.
 */
export async function listCommunities(userId: string, q?: string): Promise<CommunityDTO[]> {
  // LIKE treats % and _ as wildcards; escape them so the term is literal.
  const term = q?.replace(/[\\%_]/g, '\\$&');
  const rows = await prisma.community.findMany({
    where: term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        }
      : undefined,
    include: {
      _count: { select: { members: true, posts: { where: { removedAt: null } } } },
      members: { where: { userId }, select: { id: true } },
    },
  });

  return rows
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      college: c.college,
      owned: c.ownerId === userId,
      memberCount: c._count.members,
      postCount: c._count.posts,
      joined: c.members.length > 0,
    }))
    .sort(
      (a, b) =>
        Number(b.joined) - Number(a.joined) ||
        b.memberCount - a.memberCount ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id)
    )
    .slice(0, MAX_ROWS);
}
