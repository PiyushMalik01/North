import type { AssessmentSectionKind } from '@prisma/client';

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
