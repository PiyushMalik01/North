import type { AdminNode } from '@/lib/skills/admin';
import type { SkillDifficulty } from '@/lib/skills/types';

/** The skill form as the inputs hold it: text and numbers, before it is sent. */
export const EMPTY_NODE_FORM = {
  slug: '',
  name: '',
  description: '',
  whyNow: '',
  branchId: '',
  difficulty: 'beginner' as SkillDifficulty,
  estimatedHours: 4,
  xp: 60,
  passPercent: 70,
  topics: '',
  prerequisiteIds: [] as string[],
};

export type NodeForm = typeof EMPTY_NODE_FORM;

export const nodeFormFrom = (node: AdminNode): NodeForm => ({
  slug: node.slug,
  name: node.name,
  description: node.description,
  whyNow: node.whyNow ?? '',
  branchId: node.branchId ?? '',
  difficulty: node.difficulty,
  estimatedHours: node.estimatedHours,
  xp: node.xp,
  passPercent: node.passPercent,
  topics: node.topics.join(', '),
  prerequisiteIds: node.prerequisiteIds,
});
