import { z } from 'zod';
import { shuffle } from '@/lib/assessments/scoring';
import type { CardDef } from '@/lib/play/cards';
import { finder, openCandidates } from '@/lib/play/authored';
import { BUG_HUNT_ITEMS, PARSONS_ITEMS, PREDICT_ITEMS, WAIT_FOR_IT_ITEMS } from '@/lib/play/items';
import { todaysBugRef } from '@/lib/play/bugday';
import { seeded } from '@/lib/play/rules';
import type {
  BugHuntResponse,
  BugHuntReveal,
  ParsonsResponse,
  ParsonsReveal,
  PredictResponse,
  PredictReveal,
  WaitForItResponse,
  WaitForItReveal,
} from '@/lib/play/types';

/** PREDICT, BUG_HUNT, PARSONS and WAIT_FOR_IT: the cards about reading code. */

const index = z.number().int().min(0).max(99).nullable();

// ── PREDICT ─────────────────────────────────────────────────────────────────

const predictItem = finder(PREDICT_ITEMS);

interface PredictKey {
  index: number;
  output: string;
  explanation: string;
}

export const predictCard: CardDef<PredictResponse> = {
  xp: 3,
  response: z.object({ choice: index }),
  candidates: (learner) => openCandidates(PREDICT_ITEMS, learner),
  async build(items) {
    return items.map(({ ref, variant }) => {
      const item = predictItem(ref);
      const v = item.variants[variant % item.variants.length];
      // The options are written with the real output first; the variant shuffles them.
      const order = shuffle([0, 1, 2, 3], seeded(variant));
      const key: PredictKey = {
        index: order.indexOf(0),
        output: v.output,
        explanation: item.explanation,
      };
      return {
        payload: { title: item.title, code: v.code, options: order.map((i) => v.options[i]) },
        answer: { ...key },
        windowMs: 15_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as PredictKey; // written by `build` above
    const reveal: PredictReveal = {
      answerIndex: key.index,
      output: key.output,
      explanation: key.explanation,
    };
    return { correct: response.choice === key.index, reveal };
  },
};

// ── BUG_HUNT ────────────────────────────────────────────────────────────────

const bugItem = finder(BUG_HUNT_ITEMS);

export const bugHuntCard: CardDef<BugHuntResponse> = {
  xp: 4,
  response: z.object({ line: index }),
  // Not today's Daily Bug: its answer is shown on the answer, so it is only dealt as the daily card.
  // A card of it issued on an earlier day and answered today is accepted as is (the bug is the same for everyone).
  candidates: (learner) =>
    openCandidates(
      BUG_HUNT_ITEMS.filter((i) => i.key !== todaysBugRef(learner.now)),
      learner
    ),
  async build(items) {
    return items.map(({ ref }) => {
      const item = bugItem(ref);
      const key: BugHuntReveal = {
        bugLine: item.bugLine,
        fixedLine: item.fixedLine,
        explanation: item.explanation,
      };
      return {
        payload: { title: item.title, lines: item.lines },
        answer: { ...key },
        windowMs: 45_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as BugHuntReveal; // written by `build` above
    return { correct: response.line === key.bugLine, reveal: { ...key } };
  },
};

// ── PARSONS ─────────────────────────────────────────────────────────────────

const parsonsItem = finder(PARSONS_ITEMS);

interface ParsonsKey {
  /** Every working order, as the ids shown in the payload. */
  accepted: string[][];
  solution: string[];
  explanation: string;
  retry: boolean;
  /** The missed prompt this one retries. */
  retryOf?: string;
}

/** How many leading ids of `order` agree with the closest accepted order. */
const agreeing = (accepted: string[][], order: string[]) =>
  Math.max(
    ...accepted.map((a) => {
      let n = 0;
      while (n < order.length && n < a.length && order[n] === a[n]) n++;
      return n;
    })
  );

export const parsonsCard: CardDef<ParsonsResponse> = {
  xp: 4,
  retryXp: 2,
  response: z.object({ order: z.array(z.string().max(8)).max(12) }),
  candidates: (learner) => openCandidates(PARSONS_ITEMS, learner),
  async build(items) {
    return items.map(({ ref, variant, retry }) => {
      const item = parsonsItem(ref);
      const all = [...item.lines, item.distractor]; // the distractor is the last
      const shown = shuffle(
        all.map((_, i) => i),
        seeded(variant)
      );
      // An id is the position the line is shown at, so it says nothing about the order.
      const idOf = new Map(shown.map((orig, pos) => [orig, String(pos)]));
      const key: ParsonsKey = {
        accepted: item.accepted.map((order) => order.map((i) => idOf.get(i)!)),
        solution: item.accepted[0].map((i) => item.lines[i]),
        explanation: item.explanation,
        retry: Boolean(retry),
        ...(retry ? { retryOf: retry.of } : {}),
      };
      return {
        payload: {
          title: item.title,
          prompt: item.prompt,
          lines: shown.map((orig, pos) => ({ id: String(pos), text: all[orig] })),
          use: item.lines.length,
        },
        answer: { ...key },
        // A retry is untimed.
        windowMs: retry ? null : 60_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as ParsonsKey; // written by `build` above
    const correct = key.accepted.some(
      (a) => a.length === response.order.length && a.every((id, i) => id === response.order[i])
    );
    const reveal: ParsonsReveal =
      correct || key.retry
        ? { solution: key.solution, explanation: key.explanation }
        : { firstWrong: agreeing(key.accepted, response.order) };
    return { correct, reveal };
  },
};

// ── WAIT_FOR_IT ─────────────────────────────────────────────────────────────

const waitItem = finder(WAIT_FOR_IT_ITEMS);

export const waitForItCard: CardDef<WaitForItResponse> = {
  xp: 3,
  response: z.object({ breaks: z.boolean() }),
  candidates: (learner) => openCandidates(WAIT_FOR_IT_ITEMS, learner),
  async build(items) {
    return items.map(({ ref }) => {
      const item = waitItem(ref);
      const key: WaitForItReveal = {
        rest: item.code.slice(item.freezeAt),
        breaks: item.breaks,
        result: item.result,
        explanation: item.explanation,
      };
      return {
        payload: { code: item.code.slice(0, item.freezeAt) },
        answer: { ...key },
        windowMs: null,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as WaitForItReveal; // written by `build` above
    return { correct: response.breaks === key.breaks, reveal: { ...key } };
  },
};
