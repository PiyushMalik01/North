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
  /** A placement check was passed. The node is not done: the full test still pays XP. */
  placed: boolean;
  /** The level the learner says they already know this at, if they said. */
  claimedLevel: SkillDifficulty | null;
  /**
   * The signed-in learner's recall state. A dim node is still done and still clears
   * its dependants. Always set by the server; optional only so older fixtures compile.
   */
  dimmed?: boolean;
  lastRecalledAt?: string | null;
}

export interface KnownClaim {
  nodeId: string;
  level: SkillDifficulty;
  /** Score of the last placement check, in percent. Null until one is taken. */
  placementScore: number | null;
  placed: boolean;
}

/** A question as the learner sees it: no answer, no explanation. */
export interface PlacementQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface PlacementStart {
  token: string;
  questions: PlacementQuestion[];
}

export interface PlacementResult {
  /** Only on a pass: a miss would show how close the guesses were. */
  score: number | null;
  passed: boolean;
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

export type LessonOrigin = 'CURATED' | 'NORTH' | 'AI';

export interface SkillLessonDTO {
  id: string;
  /** Stable per node, used in the lesson's address. Falls back to the id. */
  key: string;
  title: string;
  type: LessonType;
  url: string | null;
  body: string | null;
  origin: LessonOrigin;
  source: string | null;
  minutes: number;
  completed: boolean;
  /** The question, never the answer: that comes back from the server on submit. */
  checkpoint: { prompt: string; options: string[] } | null;
  /** Only set when the lesson also has a model answer to reveal. */
  explainPrompt: string | null;
}

export interface SkillExercise {
  title: string;
  brief: string;
  bullets: string[];
  starterCode?: { filename: string; content: string }[];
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
