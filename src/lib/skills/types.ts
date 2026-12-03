/**
 * Shapes the skill endpoints return. No server imports, so the browser can use
 * them without pulling Prisma into its bundle.
 */
import type { NodeState } from '@/lib/skills/state';

export type { NodeState };

export type SkillDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type TreeKindName = 'skill' | 'subject';
export type LessonType = 'article' | 'video' | 'resource' | 'note';

export interface SkillBranchDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface SkillNodeSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  branchId: string | null;
  difficulty: SkillDifficulty;
  estimatedHours: number;
  /** Awarded when the node is completed. Informational: the server pays it. */
  xp: number;
  /** Row in the drawn tree: 0 for a root. */
  tier: number;
  prerequisiteIds: string[];
  state: NodeState;
  /** Every lesson finished, so the nodes after this one are open. */
  cleared: boolean;
  lessonsDone: number;
  lessonsTotal: number;
}

export interface SkillTreeDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: TreeKindName;
  branches: SkillBranchDTO[];
  nodes: SkillNodeSummary[];
  totals: { nodes: number; done: number; cleared: number };
}

export interface SkillLessonDTO {
  id: string;
  title: string;
  type: LessonType;
  url: string | null;
  body: string | null;
  source: string | null;
  minutes: number;
  completed: boolean;
}

export interface SkillExercise {
  title: string;
  brief: string;
  bullets: string[];
  starterCode?: { filename: string; content: string }[];
  englishPromptHint?: string;
}

export interface SkillNodeRef {
  id: string;
  slug: string;
  name: string;
  state: NodeState;
  cleared: boolean;
}

export interface SkillNodeDetail extends SkillNodeSummary {
  tree: { id: string; slug: string; name: string };
  branch: SkillBranchDTO | null;
  whyNow: string | null;
  topics: string[];
  /** Score, in percent, an assessment needs before the node counts as done. */
  passPercent: number;
  exercise: SkillExercise | null;
  lessons: SkillLessonDTO[];
  courses: { id: string; title: string; code: string | null }[];
  prerequisites: SkillNodeRef[];
  dependents: SkillNodeRef[];
}
