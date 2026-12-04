import { z } from 'zod';
import type { CardDef } from '@/lib/play/cards';
import { finder, openCandidates } from '@/lib/play/authored';
import { isAIConnected } from '@/lib/ai/openai-client';
import { shuffle } from '@/lib/assessments/scoring';
import { DUET_ITEMS, STITCH_ITEMS } from '@/lib/play/items';
import { seeded } from '@/lib/play/rules';
import type { DuetResponse, DuetReveal, StitchReveal } from '@/lib/play/types';

/** DUET and STITCH: two cards where the learner judges code or corrects Nor. */

// ── DUET ────────────────────────────────────────────────────────────────────

const duetItem = finder(DUET_ITEMS);

export const duetCard: CardDef<DuetResponse> = {
  xp: 3,
  response: z.object({ pick: z.enum(['a', 'b']), reason: z.union([z.literal(0), z.literal(1), z.literal(2)]) }).strict(),
  candidates: (learner) => openCandidates(DUET_ITEMS, learner),
  async build(items) {
    return items.map(({ ref, variant }) => {
      const item = duetItem(ref);
      const random = seeded(variant);
      const swap = random() < 0.5;
      const order = shuffle([0, 1, 2], random);
      const key: DuetReveal = {
        pick: swap ? (item.merge === 'a' ? 'b' : 'a') : item.merge,
        reason: order.indexOf(item.reason),
        explanation: item.explanation,
      };
      return {
        payload: {
          task: item.task,
          a: swap ? item.b : item.a,
          b: swap ? item.a : item.b,
          reasons: order.map((i) => item.reasons[i]),
        },
        answer: { ...key },
        windowMs: 45_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as DuetReveal; // written by `build` above
    return {
      correct: response.pick === key.pick && response.reason === key.reason,
      reveal: { ...key },
    };
  },
};

// ── STITCH ──────────────────────────────────────────────────────────────────

export const stitchItem = finder(STITCH_ITEMS);

/** A typed answer is stored with the marker's verdict; a client can never send one (see `markTyped`). */
export type StitchStored =
  | { reply: number }
  | { stitch: string; passed: boolean; feedback: string };

export const stitchCard: CardDef<StitchStored> = {
  xp: 3,
  response: z.union([
    z.object({ reply: z.number().int().min(0).max(3) }).strict(),
    z.object({ stitch: z.string(), passed: z.boolean(), feedback: z.string() }).strict(),
  ]),
  candidates: (learner) => openCandidates(STITCH_ITEMS, learner),
  async build(items) {
    const typed = await isAIConnected();
    return items.map(({ ref, variant }) => {
      const item = stitchItem(ref);
      const order = shuffle([0, 1, 2, 3], seeded(variant));
      const key: StitchReveal = { answerIndex: order.indexOf(item.correct), explanation: item.explanation };
      return {
        payload: { take: item.take, replies: order.map((i) => item.replies[i]), typed },
        answer: { ...key },
        windowMs: null,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as StitchReveal; // written by `build` above
    if ('reply' in response) {
      return { correct: response.reply === key.answerIndex, reveal: { ...key } };
    }
    return { correct: response.passed, reveal: { ...key, feedback: response.feedback } };
  },
};
