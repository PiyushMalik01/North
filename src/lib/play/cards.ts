import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { JsonValue, PlayKind } from '@/lib/play/types';
import { quizCard, echoCard } from '@/lib/play/choice';
import { bugHuntCard, parsonsCard, predictCard, waitForItCard } from '@/lib/play/cards-code';
import { swipeSortCard, eventLoopCard } from '@/lib/play/cards-sort';
import { bigOCard, regexCard } from '@/lib/play/cards-judge';
import { duetCard, stitchCard } from '@/lib/play/cards-nor';

/** Who a card is drawn for. */
export interface Learner {
  userId: string;
  /** Node ids the learner has passed (`UserSkillProgress.completedAt` set). */
  passed: ReadonlySet<string>;
  /** Only this node, when set. */
  skillId?: string;
  now: Date;
  /** Nodes that are open, in progress or done (not locked) for the learner, read on first use. */
  openNodes(): Promise<readonly { id: string; slug: string; treeSlug: string }[]>;
}

/** One card to build: the item, the prompt's variant, and the few options a kind may take. */
export interface BuildItem {
  ref: string;
  variant: number;
  /** SWIPE_SORT: how many lines the round has. */
  size?: number;
  /** PARSONS: this is the one retry, so it shows the solution whatever the result. */
  retry?: { of: string };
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
  build(items: BuildItem[]): Promise<Built[]>;
  grade(answer: Prisma.JsonValue, response: R): { correct: boolean; reveal: JsonValue };
}

export const CARDS: Partial<Record<PlayKind, CardDef>> = {
  QUIZ: quizCard,
  ECHO: echoCard,
  PREDICT: predictCard,
  BUG_HUNT: bugHuntCard,
  PARSONS: parsonsCard,
  WAIT_FOR_IT: waitForItCard,
  SWIPE_SORT: swipeSortCard,
  EVENT_LOOP: eventLoopCard,
  BIG_O: bigOCard,
  REGEX: regexCard,
  DUET: duetCard,
  STITCH: stitchCard,
};
