/** Shapes shared with the browser. No Prisma imports: this file is bundled client-side. */

import type { PublicChallenge } from '@/lib/grader';
import type { Language } from '@/lib/grader/languages';
import type { TestResult } from '@/lib/grader/types';

export type SectionKind = 'QUIZ' | 'RAPID_FIRE' | 'REASONING';
/** Every kind a section can have. CODING is served only when the runner is on and the skill has a challenge; DTOs keep the narrower SectionKind until the screen handles it. */
export type AnySectionKind = SectionKind | 'CODING';
export type AttemptStatus = 'IN_PROGRESS' | 'PENDING_REVIEW' | 'GRADED';

interface SectionSpec {
  kind: SectionKind;
  weight: number;
  questionCount: number;
  timeLimitSec: number | null;
}

export interface AssessmentSummary {
  hasTest: boolean;
  passPercent: number;
  sections: SectionSpec[];
  best: { scorePercent: number; passed: boolean } | null;
  /** An unfinished attempt the learner can pick up, or one waiting for review. */
  attempt: { id: string; status: AttemptStatus } | null;
  /** The newest attempt of any status except an expired unfinished one, so a result can be reopened. */
  latest: { id: string; status: AttemptStatus } | null;
}

/** A question as served: never the answer, explanation or rubric. */
export interface ServedQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface OpenedSection {
  kind: SectionKind;
  startedAt: string;
  /** The server's clock when it answered, so a device with the wrong time can still count down correctly. */
  now: string;
  timeLimitSec: number | null;
  questions: ServedQuestion[];
  /** Set on a CODING section only: the challenge without its hidden tests. */
  challenge?: PublicChallenge;
}

/** What a run or a submit of code reports: sample tests carry detail, hidden ones only pass or fail. */
export interface CodeVerdict {
  passedCount: number;
  total: number;
  results: TestResult[];
  compileError?: string;
}

/** A CODING section as the learner may see it. `source` is shown only once the attempt is graded. */
export interface CodingSectionDTO extends Partial<CodeVerdict> {
  language: Language;
  source?: string;
}

/** Shown only once the attempt is graded. */
export interface ReviewItem {
  prompt: string;
  options: string[];
  chosen: number | null;
  correct: number | null;
  explanation: string | null;
}

export interface AttemptSectionDTO {
  kind: SectionKind;
  weight: number;
  questionCount: number;
  timeLimitSec: number | null;
  opened: boolean;
  submitted: boolean;
  needsReview: boolean;
  /** Score, feedback and review stay null until the attempt is graded. */
  score: number | null;
  maxScore: number;
  feedback: string | null;
  review: ReviewItem[] | null;
  /** Set on a submitted CODING section. */
  coding?: CodingSectionDTO;
}

export interface AttemptDTO {
  id: string;
  status: AttemptStatus;
  startedAt: string;
  scorePercent: number | null;
  passed: boolean | null;
  xpAwarded: number;
  sections: AttemptSectionDTO[];
}
