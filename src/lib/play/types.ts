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
