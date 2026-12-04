/** Shapes shared with the browser. No Prisma imports: this file is bundled client-side. */

import type { PublicChallenge } from '@/lib/grader';
import type { Language } from '@/lib/grader/languages';
import type { TestResult } from '@/lib/grader/types';

/** CODING is served only when the runner is on and the skill has a challenge. */
export type SectionKind = 'QUIZ' | 'RAPID_FIRE' | 'REASONING' | 'CODING';
export type AttemptStatus = 'IN_PROGRESS' | 'PENDING_REVIEW' | 'GRADED';

interface SectionSpec {
  kind: SectionKind;
  weight: number;
  questionCount: number;
  timeLimitSec: number | null;
}

export interface AssessmentSummary {
  /** The node's name, for a title when the node is not in the learner's main tree (a subject topic). */
  name: string;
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
  /** Mock only: when the whole attempt closes, and the choices saved so far. */
  deadlineAt?: string | null;
  saved?: (number | null)[];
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
  /** Mock only, on a section not yet handed in: the choices autosaved so far. */
  saved?: (number | null)[];
}

export interface AttemptDTO {
  id: string;
  status: AttemptStatus;
  startedAt: string;
  scorePercent: number | null;
  passed: boolean | null;
  xpAwarded: number;
  sections: AttemptSectionDTO[];
  /** Set on a timed sitting (mock, boss, sprint) only; a skill test's attempt has none of these. */
  type?: 'MOCK' | 'BOSS' | 'SPRINT';
  title?: string;
  /** The server's clock closes the attempt here (plus a 10 s grace); `now` is the server's time when it answered. */
  deadlineAt?: string | null;
  now?: string;
}

/** One mock on offer in `GET /api/mocks`. */
export interface MockEntry {
  scope: 'tree' | 'skill';
  /** The node, on a skill's mock; null on a subject's mock exam. */
  skillId: string | null;
  slug: string | null;
  title: string;
  questionCount: number;
  minutes: number;
  /** A skill's mock adds a coding task when the runner is on and the skill has one. */
  coding: boolean;
  canStart: boolean;
  reason: string | null;
  /** Best `scorePercent` over the learner's graded attempts of this mock. */
  best: number | null;
  /** An attempt still on the clock, to resume. */
  attemptId: string | null;
}

export interface MockList {
  tree: { slug: string; name: string; kind: 'SKILL' | 'SUBJECT' };
  mocks: MockEntry[];
}

/** One boss in `GET /api/boss`. */
export interface BossEntry {
  branch: { slug: string; name: string };
  tree: string;
  state: 'locked' | 'ready' | 'running' | 'cooling' | 'defeated';
  /** Live nodes of the branch not yet proven. */
  remaining: number;
  /** When the next attempt opens, while cooling. */
  nextAt: string | null;
  attemptId: string | null;
  best: number | null;
  defeatedAt: string | null;
}

/** `GET /api/sprint`. */
export interface SprintInfo {
  tree: string;
  topics: { skillId: string; slug: string; name: string; count: number }[];
  minutes: number;
  questions: number;
  canStart: boolean;
  reason: string | null;
  attemptId: string | null;
  last: { attemptId: string; score: number; maxScore: number; at: string } | null;
}

/** `GET /api/sprint/[attemptId]/misses`. */
export interface SprintMisses {
  score: number;
  maxScore: number;
  topics: {
    skillId: string;
    slug: string;
    name: string;
    missed: number;
    questions: { prompt: string; options: string[]; answerIndex: number; chosen: number | null; explanation: string | null }[];
  }[];
}
