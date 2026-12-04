import type { Prisma, TreeKind } from '@prisma/client';
import { prisma } from '@/lib/prisma';

/** Trees a signed-out visitor may read: published and owned by the platform.
 *  A college's tree is for its members, so it is never served without a session. */
export const PUBLIC_TREE = { published: true, ownerType: 'PLATFORM' } as const;

/**
 * The read rule for skill and subject trees, as a filter on `SkillTree`.
 *
 * - signed out (`null`): published platform trees;
 * - a platform admin: every published tree;
 * - anyone else: published platform trees, plus the published trees of the
 *   college they are an ACTIVE member of. A PENDING member is not a member.
 *
 * Pass the transaction as `db` when called inside one.
 * Every learner-facing read of a tree, a node, a lesson or a test goes
 * through this, so a tree the viewer may not read answers 404, never 403.
 */
export async function readableTrees(
  userId: string | null,
  db: Prisma.TransactionClient | typeof prisma = prisma
): Promise<Prisma.SkillTreeWhereInput> {
  if (!userId) return PUBLIC_TREE;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, collegeMembership: { select: { collegeId: true, status: true } } },
  });
  if (user?.role === 'ADMIN') return { published: true };
  const member = user?.collegeMembership;
  return {
    published: true,
    OR: [
      { ownerType: 'PLATFORM' },
      ...(member?.status === 'ACTIVE'
        ? [{ ownerType: 'COLLEGE' as const, collegeId: member.collegeId }]
        : []),
    ],
  };
}

/** The read rule narrowed to one kind of tree: the skill map reads `SKILL` trees only. */
export async function readableTreesOf(
  userId: string | null,
  kind: TreeKind,
  db: Prisma.TransactionClient | typeof prisma = prisma
): Promise<Prisma.SkillTreeWhereInput> {
  return { AND: [await readableTrees(userId, db), { kind }] };
}
