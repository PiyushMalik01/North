import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { findNode } from '@/lib/skills/service';

/** An unfinished attempt younger than this is resumed instead of starting a new one. */
export const RESUME_WINDOW_MS = 2 * 60 * 60 * 1000;

/** A node ref (id or slug) to its row: 404 when unknown, 409 when retired. */
export async function resolveNode(ref: string) {
  const found = await findNode(ref);
  if (found) return found;
  const retired = await prisma.skillNode.findFirst({
    where: { retiredAt: { not: null }, OR: [{ id: ref }, { slug: ref }] },
    select: { id: true },
  });
  throw retired ? conflict('This skill has been retired.') : notFound('Skill not found');
}
