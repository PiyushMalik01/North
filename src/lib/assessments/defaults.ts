import type { AssessmentSectionKind, AssessmentType } from '@prisma/client';

/** The sections of a skill's test, and what each counts for. Weights are relative: a test counts the sections it was dealt, so with no coding section it is 25/25/50. */
export const DEFAULT_SECTIONS: {
  kind: AssessmentSectionKind;
  sortOrder: number;
  weight: number;
  questionCount: number;
  timeLimitSec?: number;
}[] = [
  { kind: 'QUIZ', sortOrder: 0, weight: 25, questionCount: 4 },
  { kind: 'RAPID_FIRE', sortOrder: 1, weight: 25, questionCount: 4, timeLimitSec: 60 },
  { kind: 'REASONING', sortOrder: 2, weight: 50, questionCount: 1 },
  // Dealt only when the runner is on and the skill has a challenge; one challenge, no clock.
  { kind: 'CODING', sortOrder: 3, weight: 40, questionCount: 1 },
];

/**
 * A mock: practice under one clock for the whole attempt. Multiple choice and
 * code only, so nothing waits for a person; it draws practice questions only.
 */
export const MOCK_DEFAULTS = {
  skill: { questions: 12, minutes: 30 },
  tree: { questions: 30, minutes: 60 },
  /** Below this many practice questions a mock is not offered. */
  minQuestions: 5,
} as const;

/** The sections of a mock; CODING only on a skill's mock, and dealt only when a challenge exists. */
export const mockSections = (questions: number, coding: boolean) => [
  { kind: 'QUIZ' as const, sortOrder: 0, weight: 60, questionCount: questions },
  ...(coding ? [{ kind: 'CODING' as const, sortOrder: 1, weight: 40, questionCount: 1 }] : []),
];

/** A timed practice sitting: a mock, a branch boss or an exam-eve sprint. All run on one whole-attempt clock. */
export const isSitting = (type: AssessmentType): type is 'MOCK' | 'BOSS' | 'SPRINT' =>
  type === 'MOCK' || type === 'BOSS' || type === 'SPRINT';

/** The branch boss: two multiple-choice phases and one challenge under one 30 minute clock. */
export const BOSS_DEFAULTS = {
  minutes: 30,
  quiz: 12,
  rapid: 8,
  /** Fewer practice questions in the branch than this and the boss is not ready. */
  minQuestions: 10,
  passPercent: 70,
  /** Paid once, on the first defeat of a boss. Decided here, never by the client. */
  xp: 150,
  cooldownMs: 48 * 60 * 60_000,
} as const;

/** The branch bosses on offer. A second boss is one more entry. */
export const BOSSES: readonly { treeSlug: string; branchSlug: string }[] = [
  { treeSlug: 'web-development', branchSlug: 'core' },
];

/** Phases fixed per attempt; RAPID_FIRE has no per-section limit, so the attempt clock is the only one. */
export const bossSections = () => [
  { kind: 'QUIZ' as const, sortOrder: 0, weight: 40, questionCount: BOSS_DEFAULTS.quiz },
  { kind: 'RAPID_FIRE' as const, sortOrder: 1, weight: 25, questionCount: BOSS_DEFAULTS.rapid },
  { kind: 'CODING' as const, sortOrder: 2, weight: 35, questionCount: 1 },
];

/** Kal exam hai: one quiz of practice questions over a subject's likeliest topics. */
export const SPRINT_DEFAULTS = { questions: 20, minutes: 25, minQuestions: 5, topics: 3 } as const;
