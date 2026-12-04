/**
 * Request and response shapes of `/api/play/**`, for screen code.
 * No Prisma import: safe in the browser bundle.
 */

/** Mirrors the `PlayKind` enum in `schema.prisma`. */
export const PLAY_KINDS = [
  'QUIZ',
  'ECHO',
  'PREDICT',
  'BUG_HUNT',
  'PARSONS',
  'WAIT_FOR_IT',
  'SWIPE_SORT',
  'EVENT_LOOP',
  'BIG_O',
  'REGEX',
  'DUET',
  'STITCH',
] as const;
export type PlayKind = (typeof PLAY_KINDS)[number];

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface PracticeXp {
  earned: number;
  cap: number;
}

/** GET /api/play/today */
export interface PlayToday {
  /** The IST play day, `YYYY-MM-DD`. */
  day: string;
  calm: boolean;
  practiceXp: PracticeXp;
  /** Null until today's Stack is dealt. */
  stack: { total: number; answered: number; finished: boolean } | null;
  echoesDue: number;
  oneShot: { number: number; state: OneShotState; tries: number };
  /** Passed nodes that went dim after two lapses in a row. They stay done. */
  dim: DimNode[];
  /** Sundays (IST): a dim node may be relit with `{ kind: 'ECHO', skill, relight: true }`. */
  relightOpen: boolean;
  aura: number;
  titles: Title[];
}

export interface DimNode {
  skillId: string;
  slug: string;
  name: string;
  dimmedAt: string;
  /** Right answers in a row; three relight the node. */
  rightInARow: number;
}

export interface Title {
  id: string;
  name: string;
  earned: boolean;
}

export interface StackRecap {
  correct: number;
  total: number;
  bestCombo: number;
  /** The node with the most misses in this deal, by title; null when nothing was missed. */
  weakSpot: string | null;
}

export type CardState = 'new' | 'open' | 'answered';

/** POST /api/play/stack */
export interface StackDTO {
  /** Null when there was nothing to deal: no Stack is stored then. */
  id: string | null;
  day: string;
  cards: {
    promptId: string;
    kind: PlayKind;
    position: number;
    state: CardState;
    correct?: boolean;
    late?: boolean;
  }[];
  recap?: StackRecap;
}

/** POST /api/play/prompts */
export interface IssueBody {
  kind: PlayKind;
  /** A skill node id, to practise one node. */
  skill?: string;
  /** PARSONS only: the id of the learner's own missed card, to try the same item again once. */
  retryOf?: string;
  /** SWIPE_SORT only: a round of 3 lines for a learner who has not finished onboarding. */
  firstWin?: true;
}
export interface IssuedPrompt {
  promptId: string;
}

/** POST /api/play/prompts/[id] */
export type PromptActionBody = { action: 'open' } | { action: 'answer'; response: JsonValue };

export interface OpenedPrompt {
  kind: PlayKind;
  /** What the card shows. Never contains the answer. */
  payload: JsonValue;
  issuedAt: string;
  /** Null for an untimed card. */
  windowMs: number | null;
  calm: boolean;
  serverNow: string;
}

/** QUIZ and ECHO payload. */
export interface ChoicePayload {
  prompt: string;
  options: string[];
  skill: string;
}
/** QUIZ response. Null is "no answer" (time ran out). */
export interface QuizResponse {
  choice: number | null;
}
/** ECHO response. */
export interface EchoResponse extends QuizResponse {
  confidence: 'sure' | 'think' | 'guess';
}
/** QUIZ and ECHO reveal. */
export interface ChoiceReveal {
  answerIndex: number;
  explanation: string | null;
}

export interface AnswerResult {
  correct: boolean;
  late: boolean;
  /** XP this card paid (the stored amount on a repeat call). */
  xp: number;
  practiceXp: PracticeXp;
  reveal: JsonValue;
  /** Correct, on-time answers in a row in this deal (or in today's free play). */
  combo: number;
  deal?: { answered: number; total: number; finished: boolean; recap?: StackRecap };
}

// The authored kinds. Reveals are type aliases so they fit `JsonValue` without a copy.

export type Lane = 'sync' | 'microtask' | 'macrotask';

export interface PredictPayload {
  title: string;
  code: string;
  options: string[];
}
export interface PredictResponse {
  choice: number | null;
}
export type PredictReveal = { answerIndex: number; output: string; explanation: string };

export interface BugHuntPayload {
  title: string;
  lines: string[];
}
export interface BugHuntResponse {
  line: number | null;
}
export type BugHuntReveal = { bugLine: number; fixedLine: string; explanation: string };

export interface ParsonsPayload {
  title: string;
  prompt: string;
  lines: { id: string; text: string }[];
  /** How many of the lines the answer uses. */
  use: number;
}
export interface ParsonsResponse {
  order: string[];
}
/** A miss gives only the first wrong position; a hit, or the retry's result, gives the solution. */
export type ParsonsReveal =
  | { firstWrong: number }
  | { solution: string[]; explanation: string };

export interface WaitForItPayload {
  /** The code typed so far. */
  code: string;
}
export interface WaitForItResponse {
  breaks: boolean;
}
export type WaitForItReveal = {
  rest: string;
  breaks: boolean;
  result: string;
  explanation: string;
};

export interface SwipeSortPayload {
  lines: { id: string; code: string }[];
}
export interface SwipeSortResponse {
  valid: Record<string, boolean>;
}
export type SwipeSortReveal = { lines: { id: string; valid: boolean; why: string }[] };

export interface EventLoopPayload {
  title: string;
  code: string;
  calls: { id: string; label: string }[];
}
export interface EventLoopResponse {
  lanes: Record<string, Lane>;
}
export type EventLoopReveal = {
  lanes: Record<string, Lane>;
  logOrder: string[];
  explanation: string;
};

export interface BigOPayload {
  title: string;
  code: string;
  /** The indexes touched, step by step, for an array of 8. */
  trace: number[][];
  options: string[];
}
export interface BigOResponse {
  choice: number | null;
}
export type BigOReveal = { answerIndex: number; answer: string; explanation: string };

export interface RegexPayload {
  label: string;
  pattern: string;
  flags: string;
  strings: { id: string; text: string }[];
}
export interface RegexResponse {
  /** Ids of the strings the learner says match. */
  matches: string[];
}
export type RegexReveal = { strings: { id: string; match: boolean }[]; explanation: string };

export interface DuetPayload {
  task: string;
  a: string;
  b: string;
  reasons: string[];
}
export interface DuetResponse {
  pick: 'a' | 'b';
  reason: 0 | 1 | 2;
}
export type DuetReveal = { pick: 'a' | 'b'; reason: number; explanation: string };

export interface StitchPayload {
  take: string;
  replies: string[];
  /** True when AI is configured, so a typed correction is offered. */
  typed: boolean;
}
/** A scripted reply, or a typed correction (40 to 600 characters, needs AI). */
export type StitchResponse = { reply: number } | { stitch: string };
export type StitchReveal = {
  answerIndex: number;
  explanation: string;
  /** The marker's note on a typed correction. */
  feedback?: string;
};

// The Daily One-Shot.

export type OneShotState = 'new' | 'playing' | 'solved' | 'failed';

/** GET and POST /api/play/oneshot */
export interface OneShotDTO {
  number: number;
  day: string;
  title: string;
  code: string;
  tries: number;
  maxTries: number;
  guesses: { text: string; correct: boolean }[];
  /** The hints revealed so far, one per miss. */
  hints: string[];
  state: OneShotState;
  /** Only once the puzzle is solved or failed. */
  output?: string;
  explanation?: string;
  share?: string;
  /** POST only: XP this guess paid. */
  xp?: number;
}
