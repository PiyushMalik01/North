import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { readableTrees } from '@/lib/skills/access';

/**
 * The read rule for papers, as a filter on `Paper`: published, on a readable
 * tree, and either a platform paper or one of the reader's own college (ACTIVE
 * member). A platform admin reads every published paper. Anything else is a 404,
 * never a 403. Pass the transaction as `db` when called inside one.
 */
export async function readablePapers(
  userId: string,
  db: Prisma.TransactionClient | typeof prisma = prisma
): Promise<Prisma.PaperWhereInput> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, collegeMembership: { select: { collegeId: true, status: true } } },
  });
  const tree = await readableTrees(userId, db);
  if (user?.role === 'ADMIN') return { published: true, tree };
  const member = user?.collegeMembership;
  return {
    published: true,
    tree,
    OR: [
      { collegeId: null },
      ...(member?.status === 'ACTIVE' ? [{ collegeId: member.collegeId }] : []),
    ],
  };
}
