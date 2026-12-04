import { z } from 'zod';
import { id, nodeFields, slug, text } from '@/lib/skills/admin-schemas';

/**
 * What a college's staff may send to edit that college's trees. Staff never set
 * numbers: XP and the pass mark are not in these schemas, and the node objects
 * are not strict, so a body that carries them has them dropped, not obeyed.
 */

export const MAX_COLLEGE_TREES = 40;
export const MAX_OPS = 50;
/** XP is forced to 0 for a college node, and the pass mark is the platform default. */
export const COLLEGE_NODE_XP = 0;
export const DEFAULT_PASS_PERCENT = 70;

export const collegeTreeCreate = z.object({
  slug,
  name: text(120),
  description: text(600),
  category: text(60),
});

const staffNodeFields = z.object(nodeFields).omit({ xp: true, passPercent: true }).shape;

export const collegeSkillMutation = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('tree.update'),
    id,
    data: z
      .object({ name: text(120), description: text(600), category: text(60), published: z.boolean() })
      .partial(),
  }),
  z.strictObject({
    op: z.literal('branch.create'),
    data: z.object({ treeId: id, slug, name: text(80), description: text(300) }),
  }),
  z.strictObject({
    op: z.literal('branch.update'),
    id,
    data: z.object({ name: text(80), description: text(300) }).partial(),
  }),
  z.strictObject({
    op: z.literal('node.create'),
    data: z.object({ treeId: id, slug, ...staffNodeFields }),
  }),
  z.strictObject({ op: z.literal('node.update'), id, data: z.object(staffNodeFields).partial() }),
  z.strictObject({ op: z.literal('node.retire'), id, retired: z.boolean() }),
  z.strictObject({ op: z.literal('node.setPrerequisites'), id, prerequisiteIds: z.array(id).max(50) }),
]);

export type CollegeSkillMutation = z.infer<typeof collegeSkillMutation>;

export const collegeTreesBody = z.union([
  z.strictObject({ action: z.literal('create'), tree: collegeTreeCreate }),
  z.strictObject({ ops: z.array(z.looseObject({ op: z.string() })).min(1).max(MAX_OPS) }),
]);
