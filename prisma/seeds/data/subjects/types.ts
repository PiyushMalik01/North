import type { SeedChoiceQuestion, SeedReasoningQuestion } from '../questions/types';

/**
 * One topic of a subject tree. It becomes a SkillNode, so progress, unlocking
 * and the per-node skill test work as they do for any node.
 * Question keys are `<tree-slug>:<topic-slug>:q01` ... (test), `:r01` ... (reasoning), `:p01` ... (practice).
 */
export interface SubjectTopic {
  /** Unique inside this subject only. */
  slug: string;
  name: string;
  /** What the topic covers, one or two sentences. */
  description: string;
  /** One sentence: why a student meets this topic at this point. */
  whyNow: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  /** Drives the XP reward (15 XP per hour, to the nearest ten), as for every node. */
  estimatedHours: number;
  /** 5 to 7 syllabus bullet points. */
  syllabus: string[];
  /** Slugs of topics in the same subject. */
  prerequisites: string[];
  /** 6 QUIZ, 6 RAPID_FIRE. */
  choice: SeedChoiceQuestion[];
  /** 2 reasoning tasks, each with a 3 to 5 point rubric. */
  reasoning: SeedReasoningQuestion[];
  /** 3 QUIZ and 3 RAPID_FIRE, never a rewording of a test question. */
  practice: SeedChoiceQuestion[];
}

/** A unit: a group of topics, stored as a SkillBranch. */
export interface SubjectUnit {
  name: string;
  description: string;
  topics: SubjectTopic[];
}

export interface SubjectData {
  /** The SkillTree slug, for example `dsa`. Also the prefix of every question key. */
  slug: string;
  name: string;
  description: string;
  category: string;
  /** Units in teaching order. */
  units: SubjectUnit[];
}

/** The counts every topic must have. The data test enforces them. */
export const TOPIC_COUNTS = { quiz: 6, rapidFire: 6, reasoning: 2, practiceQuiz: 3, practiceRapidFire: 3 } as const;
