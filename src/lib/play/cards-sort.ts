import { z } from 'zod';
import type { CardDef } from '@/lib/play/cards';
import { balancedSample, finder, openCandidates, passesRound, POOL_SKILL } from '@/lib/play/authored';
import { EVENT_LOOP_ITEMS, SWIPE_LINES } from '@/lib/play/items';
import { seeded } from '@/lib/play/rules';
import type {
  EventLoopResponse,
  EventLoopReveal,
  SwipeSortResponse,
  SwipeSortReveal,
} from '@/lib/play/types';

/** SWIPE_SORT and EVENT_LOOP: the cards that sort things into two or three bins. */

// ── SWIPE_SORT ──────────────────────────────────────────────────────────────

/** The whole pool is one ref, so one round pays per play day. */
export const SWIPE_REF = 'swipe:pool';
export const SWIPE_ROUND = 8;
/** A round for a learner who has not finished onboarding. */
export const SWIPE_FIRST_WIN = 3;

const valid = SWIPE_LINES.filter((l) => l.valid);
const invalid = SWIPE_LINES.filter((l) => !l.valid);

export const swipeSortCard: CardDef<SwipeSortResponse> = {
  xp: 3,
  response: z.object({
    valid: z
      .record(z.string().max(8), z.boolean())
      .refine((r) => Object.keys(r).length <= SWIPE_ROUND),
  }),
  candidates: (learner) => openCandidates([{ key: SWIPE_REF, skill: POOL_SKILL }], learner),
  async build(items) {
    return items.map(({ variant, size }) => {
      const round = balancedSample(valid, invalid, size ?? SWIPE_ROUND, seeded(variant));
      // An id is the position in the round, so it says nothing about the line.
      const lines = round.map((l, i) => ({ id: String(i), l }));
      return {
        payload: { lines: lines.map(({ id, l }) => ({ id, code: l.code })) },
        answer: { lines: lines.map(({ id, l }) => ({ id, valid: l.valid, why: l.why })) },
        windowMs: 20_000,
      };
    });
  },
  grade(answer, response) {
    const { lines } = answer as unknown as SwipeSortReveal; // written by `build` above
    // A line left out counts wrong.
    const right = lines.filter((l) => response.valid[l.id] === l.valid).length;
    return { correct: passesRound(right, lines.length), reveal: { lines } };
  },
};

// ── EVENT_LOOP ──────────────────────────────────────────────────────────────

const loopItem = finder(EVENT_LOOP_ITEMS);
const lane = z.enum(['sync', 'microtask', 'macrotask']);
const CALL_MS = 4_000;
const MAX_CALLS = Math.max(...EVENT_LOOP_ITEMS.map((i) => i.calls.length));

export const eventLoopCard: CardDef<EventLoopResponse> = {
  xp: 3,
  response: z.object({
    lanes: z.record(z.string().max(8), lane).refine((r) => Object.keys(r).length <= MAX_CALLS),
  }),
  candidates: (learner) => openCandidates(EVENT_LOOP_ITEMS, learner),
  async build(items) {
    return items.map(({ ref }) => {
      const item = loopItem(ref);
      const calls = item.calls.map((c, i) => ({ id: `c${i}`, ...c }));
      const key: EventLoopReveal = {
        lanes: Object.fromEntries(calls.map((c) => [c.id, c.lane])),
        logOrder: item.logOrder,
        explanation: item.explanation,
      };
      return {
        payload: {
          title: item.title,
          code: item.code,
          calls: calls.map(({ id, label }) => ({ id, label })),
        },
        answer: { ...key },
        windowMs: CALL_MS * calls.length,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as EventLoopReveal; // written by `build` above
    const ids = Object.keys(key.lanes);
    const right = ids.filter((id) => response.lanes[id] === key.lanes[id]).length;
    return { correct: passesRound(right, ids.length), reveal: { ...key } };
  },
};
