import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { JsonValue, PlayKind } from '@/lib/play/types';
import { quizCard, echoCard } from '@/lib/play/choice';

/** Who a card is drawn for. */
export interface Learner {
  userId: string;
  /** Node ids the learner has passed (`UserSkillProgress.completedAt` set). */
  passed: ReadonlySet<string>;
  /** Only this node, when set. */
  skillId?: string;
  now: Date;
}

export interface Candidate {
  ref: string;
  skillId: string | null;
}

export interface Built {
  /** What the client may see. Never the answer or anything that gives it away. */
  payload: Prisma.InputJsonValue;
  /** Server-only key, handed back to `grade`. */
  answer: Prisma.InputJsonValue;
  /** Null for an untimed card, which is never late. */
  windowMs: number | null;
}

/** One kind of play card. A new kind is one definition plus one line in `CARDS`. */
export interface CardDef<R = unknown> {
  xp: number;
  /** Paid instead of `xp` by one retry of the same item after a miss, the same day. */
  retryXp?: number;
  response: z.ZodType<R>;
  candidates(learner: Learner): Promise<Candidate[]>;
  /** Build several cards in one go (one query for a whole deal), in the order given. */
  build(items: { ref: string; variant: number }[]): Promise<Built[]>;
  grade(answer: Prisma.JsonValue, response: R): { correct: boolean; reveal: JsonValue };
}

export const CARDS: Partial<Record<PlayKind, CardDef>> = {
  QUIZ: quizCard,
  ECHO: echoCard,
};
