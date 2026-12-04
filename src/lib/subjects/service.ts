import { prisma } from '@/lib/prisma';
import { badRequest, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { readableTreesOf } from '@/lib/skills/access';
import { standingsFor } from '@/lib/skills/service';

/** Enough for any catalogue North will hold; stops the read being unbounded. */
const MAX_SUBJECTS = 100;
export const MAX_FOLLOWED = 12;

export interface SubjectSummary {
  slug: string;
  name: string;
  description: string;
  category: string;
  owner: 'platform' | 'college';
  topics: number;
  /** Topics this learner has cleared (finished by reading, proving or placement). */
  passed: number;
  followed: boolean;
}

/** Every subject tree this learner may read: followed first, then by sort order. Four queries. */
export async function listSubjects(userId: string): Promise<SubjectSummary[]> {
  const [trees, followedRows] = await Promise.all([
    prisma.skillTree.findMany({
      where: await readableTreesOf(userId, 'SUBJECT'),
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      // shortcut: the cap applies before the followed-first sort, so a followed subject past it is not listed; page this when a learner can read more than MAX_SUBJECTS.
      take: MAX_SUBJECTS,
      select: { id: true, slug: true, name: true, description: true, category: true, ownerType: true },
    }),
    prisma.userSubject.findMany({ where: { userId }, select: { treeId: true } }),
  ]);
  const followed = new Set(followedRows.map((r) => r.treeId));
  const { byTree } = await standingsFor(
    prisma,
    userId,
    trees.map((t) => t.id)
  );
  const rows = trees.map((t): SubjectSummary => {
    const nodes = byTree.get(t.id) ?? [];
    return {
      slug: t.slug,
      name: t.name,
      description: t.description,
      category: t.category,
      owner: t.ownerType === 'COLLEGE' ? 'college' : 'platform',
      topics: nodes.length,
      passed: nodes.filter((n) => n.cleared).length,
      followed: followed.has(t.id),
    };
  });
  // Array sort is stable, so the sort order is kept inside each group.
  return rows.sort((a, b) => Number(b.followed) - Number(a.followed));
}

/** Replace the followed set with exactly these slugs. Refuses the whole request if any is not a readable subject. */
export async function setSubjects(userId: string, slugs: string[]): Promise<void> {
  if (slugs.length > MAX_FOLLOWED) throw badRequest(`You can follow at most ${MAX_FOLLOWED} subjects`);
  if (new Set(slugs).size !== slugs.length) throw badRequest('Each subject can be listed once');

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const trees = await tx.skillTree.findMany({
      where: { AND: [await readableTreesOf(userId, 'SUBJECT', tx), { slug: { in: slugs } }] },
      select: { id: true },
    });
    if (trees.length !== slugs.length) throw notFound('Subject not found');
    await tx.userSubject.deleteMany({ where: { userId } });
    await tx.userSubject.createMany({ data: trees.map((t) => ({ userId, treeId: t.id })) });
  });
}
