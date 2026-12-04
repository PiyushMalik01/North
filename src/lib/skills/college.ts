import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { lockTree, mutateSkills, readAdminTrees } from '@/lib/skills/admin';
import {
  COLLEGE_NODE_XP,
  DEFAULT_PASS_PERCENT,
  MAX_COLLEGE_TREES,
  MAX_TREE_SLUG,
  collegeSkillMutation,
  collegeTreeCreate,
  type CollegeSkillMutation,
} from '@/lib/skills/college-schemas';
import type { z } from 'zod';
import { namespacedSlug } from '@/lib/skills/college-staff';

/**
 * A college's staff editing that college's own trees. Every query that takes an
 * id from the request also filters by the college, so a tree of another
 * college or of the platform answers 404, the same as one that does not exist.
 */

const owned = (collegeId: string) => ({ ownerType: 'COLLEGE', collegeId }) as const satisfies Prisma.SkillTreeWhereInput;
const TREE_NOT_FOUND = 'Tree not found';

export const listCollegeTrees = (collegeId: string) => readAdminTrees(owned(collegeId));

export async function createCollegeTree(
  college: { id: string; slug: string },
  input: z.infer<typeof collegeTreeCreate>
) {
  const collegeId = college.id;
  const stored = { ...input, slug: namespacedSlug(college.slug, input.slug, MAX_TREE_SLUG) };
  const id = await prisma.$transaction(async (tx) => {
    // Count inside the lock, so two requests at once cannot both pass the cap.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`college-trees:${collegeId}`}))`;
    if ((await tx.skillTree.count({ where: owned(collegeId) })) >= MAX_COLLEGE_TREES)
      throw conflict(`A college can keep at most ${MAX_COLLEGE_TREES} trees.`);
    if (await tx.skillTree.count({ where: { slug: stored.slug } })) throw conflict('That slug is taken.');
    // `published` defaults to true in the schema: a new college tree starts hidden.
    return (
      await tx.skillTree.create({
        data: { ...stored, kind: 'SUBJECT', ownerType: 'COLLEGE', collegeId, published: false },
        select: { id: true },
      })
    ).id;
  });
  return (await readAdminTrees({ id }))[0];
}

/** The tree an operation touches, found only if this college owns it. */
async function ownedTreeId(collegeId: string, m: CollegeSkillMutation): Promise<string> {
  const tree = owned(collegeId);
  let found: string | undefined;
  switch (m.op) {
    case 'tree.update':
      found = (await prisma.skillTree.findFirst({ where: { id: m.id, ...tree }, select: { id: true } }))?.id;
      break;
    case 'branch.create':
    case 'node.create':
      found = (await prisma.skillTree.findFirst({ where: { id: m.data.treeId, ...tree }, select: { id: true } }))?.id;
      break;
    case 'branch.update':
      found = (await prisma.skillBranch.findFirst({ where: { id: m.id, tree }, select: { treeId: true } }))?.treeId;
      break;
    default:
      found = (await prisma.skillNode.findFirst({ where: { id: m.id, tree }, select: { treeId: true } }))?.treeId;
  }
  if (!found) throw notFound(TREE_NOT_FOUND);
  return found;
}

async function updateTree(treeId: string, data: Extract<CollegeSkillMutation, { op: 'tree.update' }>['data']) {
  await prisma.$transaction(async (tx) => {
    await lockTree(tx, treeId);
    if (data.published && (await tx.skillNode.count({ where: { treeId, retiredAt: null } })) === 0)
      throw conflict('Add at least one skill before publishing this tree.');
    await tx.skillTree.update({ where: { id: treeId }, data });
  });
}

/**
 * Apply one change. Operations that need an id from the request are resolved
 * against this college first; node prerequisites and branches are then held to
 * the same tree by `mutateSkills`. Prerequisites in another tree are refused there.
 */
export async function mutateCollegeSkills(collegeId: string, m: CollegeSkillMutation): Promise<string> {
  const treeId = await ownedTreeId(collegeId, m);
  switch (m.op) {
    case 'tree.update':
      await updateTree(treeId, m.data);
      return m.id;
    case 'node.create':
      return mutateSkills({ ...m, data: { ...m.data, xp: COLLEGE_NODE_XP, passPercent: DEFAULT_PASS_PERCENT } });
    default:
      // The schema drops xp and passPercent, so an update never touches them.
      return mutateSkills(m);
  }
}

const ALLOWED_OPS = new Set([
  'tree.update',
  'branch.create',
  'branch.update',
  'node.create',
  'node.update',
  'node.retire',
  'node.setPrerequisites',
]);

/** Lesson operations and anything else outside the list are 403, before the shape is read. */
export function parseCollegeOp(raw: { op: string }): CollegeSkillMutation {
  if (!ALLOWED_OPS.has(raw.op)) throw forbidden('That change is not available to a college.');
  return collegeSkillMutation.parse(raw);
}
