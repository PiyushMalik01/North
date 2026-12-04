import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { readableTrees } from '@/lib/skills/access';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { findNode } from '@/lib/skills/service';

/** An unfinished attempt younger than this is resumed instead of starting a new one. */
export const RESUME_WINDOW_MS = 2 * 60 * 60 * 1000;

/**
 * A node ref (id, or slug in the primary skill tree) to its row, on a tree the
 * learner may read: 404 when unknown or unreadable, 409 when that node is retired.
 */
export async function resolveNode(userId: string, ref: string) {
  const found = await findNode(userId, ref);
  if (found) return found;
  const tree = await readableTrees(userId);
  const retired = await prisma.skillNode.findFirst({
    where: {
      retiredAt: { not: null },
      OR: [{ id: ref, tree }, { slug: ref, tree: { AND: [tree, { slug: PRIMARY_TREE_SLUG }] } }],
    },
    select: { id: true },
  });
  throw retired ? conflict('This skill has been retired.') : notFound('Skill not found');
}
