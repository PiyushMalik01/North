import { describe, expect, it } from 'vitest';
import type { Learner } from '@/lib/play/cards';
import { bugHuntCard, parsonsCard, predictCard, waitForItCard } from '@/lib/play/cards-code';
import { bigOCard, regexCard } from '@/lib/play/cards-judge';
import { eventLoopCard, swipeSortCard, SWIPE_REF } from '@/lib/play/cards-sort';
import {
  BIG_O_ITEMS,
  BUG_HUNT_ITEMS,
  EVENT_LOOP_ITEMS,
  PARSONS_ITEMS,
  PREDICT_ITEMS,
  REGEX_ITEMS,
  WAIT_FOR_IT_ITEMS,
} from '@/lib/play/items';
import { itemRefFor, normalise, puzzleNumber } from '@/lib/play/oneshot';
import { playDay } from '@/lib/play/rules';
import type { Built } from '@/lib/play/cards';

const learner = (slugs: string[], skillId?: string): Learner => ({
  userId: 'u',
  passed: new Set(),
  now: new Date(),
  skillId,
  openNodes: async () => slugs.map((slug) => ({ id: `node-${slug}`, slug })),
});

const one = async (def: { build: (i: { ref: string; variant: number; size?: number }[]) => Promise<Built[]> }, ref: string, variant = 7, size?: number) =>
  (await def.build([{ ref, variant, size }]))[0];
const key = (b: Built) => b.answer as Record<string, unknown>;

describe('candidates', () => {
  it('are the items of an open node, and nothing for a locked one', async () => {
    for (const [def, items] of [
      [predictCard, PREDICT_ITEMS],
      [bugHuntCard, BUG_HUNT_ITEMS],
      [parsonsCard, PARSONS_ITEMS],
      [waitForItCard, WAIT_FOR_IT_ITEMS],
      [eventLoopCard, EVENT_LOOP_ITEMS],
      [bigOCard, BIG_O_ITEMS],
      [regexCard, REGEX_ITEMS],
    ] as const) {
      const open = await def.candidates(learner(['js-modern']));
      expect(open.map((c) => c.ref).sort()).toEqual(items.map((i) => i.key).sort());
      expect(open.every((c) => c.skillId === 'node-js-modern')).toBe(true);
      expect(await def.candidates(learner(['react-19']))).toEqual([]);
    }
    expect(await swipeSortCard.candidates(learner(['js-modern']))).toEqual([
      { ref: SWIPE_REF, skillId: 'node-js-modern' },
    ]);
    expect(await swipeSortCard.candidates(learner([]))).toEqual([]);
  });

  it('honour a single-node filter', async () => {
    expect(await predictCard.candidates(learner(['js-modern'], 'other'))).toEqual([]);
    expect((await predictCard.candidates(learner(['js-modern'], 'node-js-modern'))).length).toBe(30);
  });
});

describe('payloads never carry the answer', () => {
  it('for every kind', async () => {
    const cases: [Built, string[]][] = [
      [await one(predictCard, PREDICT_ITEMS[0].key), [PREDICT_ITEMS[0].explanation]],
      [await one(bugHuntCard, BUG_HUNT_ITEMS[0].key), [BUG_HUNT_ITEMS[0].explanation, BUG_HUNT_ITEMS[0].fixedLine]],
      [await one(parsonsCard, PARSONS_ITEMS[0].key), [PARSONS_ITEMS[0].explanation]],
      [await one(waitForItCard, WAIT_FOR_IT_ITEMS[1].key), [WAIT_FOR_IT_ITEMS[1].explanation, WAIT_FOR_IT_ITEMS[1].result]],
      [await one(eventLoopCard, EVENT_LOOP_ITEMS[0].key), [EVENT_LOOP_ITEMS[0].explanation, '"macrotask"', '"microtask"']],
      [await one(bigOCard, BIG_O_ITEMS[0].key), [BIG_O_ITEMS[0].explanation]],
      [await one(regexCard, REGEX_ITEMS[0].key), [REGEX_ITEMS[0].explanation]],
    ];
    for (const [built, secrets] of cases) {
      const text = JSON.stringify(built.payload);
      for (const secret of secrets) expect(text).not.toContain(secret);
    }
  });

  it('keep a wait-for-it item cut before the deciding part', async () => {
    const item = WAIT_FOR_IT_ITEMS[1];
    const built = await one(waitForItCard, item.key);
    expect(built.payload).toEqual({ code: item.code.slice(0, item.freezeAt) });
    expect(built.windowMs).toBeNull();
  });
});

describe('PREDICT', () => {
  const item = PREDICT_ITEMS[0];

  it('shuffles by variant and keeps the key in step', async () => {
    const orders = new Set<string>();
    const codes = new Set<string>();
    for (let variant = 0; variant < 12; variant++) {
      const b = await one(predictCard, item.key, variant);
      const p = b.payload as { options: string[]; code: string };
      const v = item.variants[variant % item.variants.length];
      expect(p.options[key(b).index as number]).toBe(v.output);
      expect([...p.options].sort()).toEqual([...v.options].sort());
      orders.add(p.options.join('|'));
      codes.add(p.code);
    }
    expect(orders.size).toBeGreaterThan(3);
    expect(codes.size).toBe(item.variants.length);
  });

  it('grades the choice, and a missing one is wrong', async () => {
    const b = await one(predictCard, item.key, 3);
    const index = key(b).index as number;
    expect(predictCard.grade(b.answer as never, { choice: index })).toMatchObject({
      correct: true,
      reveal: { answerIndex: index, output: item.variants[3 % item.variants.length].output },
    });
    expect(predictCard.grade(b.answer as never, { choice: (index + 1) % 4 }).correct).toBe(false);
    expect(predictCard.grade(b.answer as never, { choice: null }).correct).toBe(false);
    expect(b.windowMs).toBe(15_000);
  });
});

describe('BUG_HUNT', () => {
  it('is right only on the bug line', async () => {
    const item = BUG_HUNT_ITEMS[0];
    const b = await one(bugHuntCard, item.key);
    expect(bugHuntCard.grade(b.answer as never, { line: item.bugLine })).toMatchObject({
      correct: true,
      reveal: { bugLine: item.bugLine, fixedLine: item.fixedLine },
    });
    expect(bugHuntCard.grade(b.answer as never, { line: item.bugLine + 1 }).correct).toBe(false);
    expect(bugHuntCard.grade(b.answer as never, { line: null }).correct).toBe(false);
  });
});

describe('PARSONS', () => {
  const item = PARSONS_ITEMS.find((i) => i.key === 'parsons:range')!;

  const order = (b: Built, indexes: number[]) => {
    const accepted = key(b).accepted as string[][];
    // Map an item index to the id it was shown with, through the accepted orders.
    return indexes.map((i) => accepted[0][i]);
  };

  it('shows one extra line, shuffled by variant, with ids that say nothing', async () => {
    const shown = new Set<string>();
    for (let variant = 0; variant < 10; variant++) {
      const b = await one(parsonsCard, item.key, variant);
      const p = b.payload as { lines: { id: string; text: string }[]; use: number };
      expect(p.lines).toHaveLength(item.lines.length + 1);
      expect(p.use).toBe(item.lines.length);
      expect(p.lines.map((l) => l.id)).toEqual(p.lines.map((_, i) => String(i)));
      expect(p.lines.map((l) => l.text).sort()).toEqual([...item.lines, item.distractor].sort());
      shown.add(p.lines.map((l) => l.text).join('|'));
    }
    expect(shown.size).toBeGreaterThan(3);
  });

  it('accepts every accepted order, and a miss gives only the first wrong position', async () => {
    const b = await one(parsonsCard, item.key, 5);
    for (const a of key(b).accepted as string[][]) {
      expect(parsonsCard.grade(b.answer as never, { order: a }).correct).toBe(true);
    }
    const right = order(b, item.lines.map((_, i) => i));
    const wrong = [...right.slice(0, 2), ...right.slice(2).reverse()];
    const miss = parsonsCard.grade(b.answer as never, { order: wrong });
    expect(miss.correct).toBe(false);
    expect(miss.reveal).toEqual({ firstWrong: 2 });
    expect(parsonsCard.grade(b.answer as never, { order: right.slice(0, 3) }).correct).toBe(false);
    expect(parsonsCard.grade(b.answer as never, { order: [] }).reveal).toEqual({ firstWrong: 0 });
  });

  it('shows the solution on a hit, and on a retry whatever the result', async () => {
    const hit = await one(parsonsCard, item.key, 5);
    const a = (key(hit).accepted as string[][])[0];
    expect(parsonsCard.grade(hit.answer as never, { order: a }).reveal).toMatchObject({
      solution: item.lines,
      explanation: item.explanation,
    });
    const [retry] = await parsonsCard.build([{ ref: item.key, variant: 6, retry: { of: 'p1' } }]);
    expect(retry.windowMs).toBeNull();
    expect(parsonsCard.grade(retry.answer as never, { order: [] }).reveal).toMatchObject({
      solution: item.lines,
    });
    expect((await one(parsonsCard, item.key)).windowMs).toBe(60_000);
    expect(parsonsCard.retryXp).toBe(2);
  });
});

describe('WAIT_FOR_IT', () => {
  it('grades the guess and reveals the rest', async () => {
    const item = WAIT_FOR_IT_ITEMS.find((i) => i.breaks)!;
    const b = await one(waitForItCard, item.key);
    const hit = waitForItCard.grade(b.answer as never, { breaks: true });
    expect(hit).toMatchObject({
      correct: true,
      reveal: { rest: item.code.slice(item.freezeAt), result: item.result },
    });
    expect(waitForItCard.grade(b.answer as never, { breaks: false }).correct).toBe(false);
  });
});

describe('SWIPE_SORT', () => {
  const answers = (b: Built) => key(b).lines as { id: string; valid: boolean }[];
  const respond = (b: Built, right: number, skip = 0) => ({
    valid: Object.fromEntries(
      answers(b)
        .slice(0, answers(b).length - skip)
        .map((l, i) => [l.id, i < right ? l.valid : !l.valid])
    ),
  });

  it('samples a round of 8, half valid, by variant', async () => {
    const seen = new Set<string>();
    for (let variant = 0; variant < 8; variant++) {
      const b = await one(swipeSortCard, SWIPE_REF, variant);
      const lines = (b.payload as { lines: { code: string }[] }).lines;
      expect(lines).toHaveLength(8);
      expect(answers(b).filter((l) => l.valid)).toHaveLength(4);
      seen.add(lines.map((l) => l.code).join('|'));
      expect(JSON.stringify(b.payload)).not.toContain('"valid"');
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('passes at exactly 75 percent, and a missing line counts wrong', async () => {
    const b = await one(swipeSortCard, SWIPE_REF, 1);
    expect(swipeSortCard.grade(b.answer as never, respond(b, 6, 0)).correct).toBe(true);
    expect(swipeSortCard.grade(b.answer as never, respond(b, 5, 0)).correct).toBe(false);
    // Six judged right and two left out is 6 of 8; seven judged and one missing at the end is 6 right of 8.
    expect(swipeSortCard.grade(b.answer as never, respond(b, 8, 2)).correct).toBe(true);
    expect(swipeSortCard.grade(b.answer as never, respond(b, 8, 3)).correct).toBe(false);
    expect(swipeSortCard.grade(b.answer as never, { valid: {} }).correct).toBe(false);
  });

  it('makes a first-win round of 3 that needs all three', async () => {
    const b = await one(swipeSortCard, SWIPE_REF, 2, 3);
    expect(answers(b)).toHaveLength(3);
    expect(swipeSortCard.grade(b.answer as never, respond(b, 3)).correct).toBe(true);
    expect(swipeSortCard.grade(b.answer as never, respond(b, 2)).correct).toBe(false);
  });
});

describe('EVENT_LOOP', () => {
  const item = EVENT_LOOP_ITEMS[0];

  it('allows 4 seconds a call, and hides the lanes', async () => {
    const b = await one(eventLoopCard, item.key);
    expect(b.windowMs).toBe(4_000 * item.calls.length);
    expect((b.payload as { calls: object[] }).calls[0]).toEqual({ id: 'c0', label: item.calls[0].label });
  });

  it('passes at 4 of 5 and fails at 3 of 5', async () => {
    const b = await one(eventLoopCard, item.key);
    const lanes = key(b).lanes as Record<string, 'sync' | 'microtask' | 'macrotask'>;
    const flip = (n: number) =>
      Object.fromEntries(
        Object.entries(lanes).map(([id, l], i) => [id, i < n ? (l === 'sync' ? 'macrotask' : 'sync') : l])
      );
    expect(eventLoopCard.grade(b.answer as never, { lanes: flip(0) as never }).correct).toBe(true);
    expect(eventLoopCard.grade(b.answer as never, { lanes: flip(1) as never }).correct).toBe(true);
    expect(eventLoopCard.grade(b.answer as never, { lanes: flip(2) as never }).correct).toBe(false);
    expect(eventLoopCard.grade(b.answer as never, { lanes: {} }).correct).toBe(false);
    expect(eventLoopCard.grade(b.answer as never, { lanes: lanes as never }).reveal).toMatchObject({
      logOrder: item.logOrder,
    });
  });
});

describe('BIG_O', () => {
  it('lists the three options in a fixed order and grades the index', async () => {
    const item = BIG_O_ITEMS.find((i) => i.answer === 'O(n log n)')!;
    const b = await one(bigOCard, item.key);
    const p = b.payload as { options: string[]; trace: number[][] };
    expect(p.options).toEqual(['O(n)', 'O(n log n)', 'O(n^2)']);
    expect(p.trace).toEqual(item.trace);
    expect(bigOCard.grade(b.answer as never, { choice: 1 }).correct).toBe(true);
    expect(bigOCard.grade(b.answer as never, { choice: 2 }).correct).toBe(false);
    expect(bigOCard.grade(b.answer as never, { choice: null }).correct).toBe(false);
    expect(b.windowMs).toBe(12_000);
  });
});

describe('REGEX', () => {
  const item = REGEX_ITEMS[0];
  const strings = (b: Built) => key(b).strings as { id: string; match: boolean }[];
  const judge = (b: Built, wrong: number) => ({
    matches: strings(b)
      .filter((s, i) => (i < wrong ? !s.match : s.match))
      .map((s) => s.id),
  });

  it('samples 4 matching and 4 not, by variant', async () => {
    const seen = new Set<string>();
    for (let variant = 0; variant < 8; variant++) {
      const b = await one(regexCard, item.key, variant);
      expect(strings(b)).toHaveLength(8);
      expect(strings(b).filter((s) => s.match)).toHaveLength(4);
      seen.add((b.payload as { strings: { text: string }[] }).strings.map((s) => s.text).join('|'));
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('passes at 6 of 8 and fails at 5 of 8', async () => {
    const b = await one(regexCard, item.key, 4);
    expect(regexCard.grade(b.answer as never, judge(b, 0)).correct).toBe(true);
    expect(regexCard.grade(b.answer as never, judge(b, 2)).correct).toBe(true);
    expect(regexCard.grade(b.answer as never, judge(b, 3)).correct).toBe(false);
    expect(regexCard.grade(b.answer as never, { matches: [] }).correct).toBe(false);
  });
});

describe('one-shot rules', () => {
  it('compares after trimming, collapsing spaces and dropping one pair of quotes', () => {
    expect(normalise('  "a   b" ')).toBe('a b');
    expect(normalise("'ab'")).toBe('ab');
    expect(normalise('""ab""')).toBe('"ab"');
    expect(normalise("'ab")).toBe("'ab");
    expect(normalise('true  false')).toBe('true false');
    expect(normalise(' "TRUE  False" ')).toBe('true false');
  });

  it('keeps every one-shot output within what a guess may hold', () => {
    for (const item of PREDICT_ITEMS.filter((i) => i.oneShot)) {
      for (const v of item.variants) expect(v.output.length, item.key).toBeLessThanOrEqual(24);
    }
  });

  it('bounds the entries of a swipe, lane and regex response to its round', () => {
    const many = (n: number, value: unknown) =>
      Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, value]));
    expect(swipeSortCard.response.safeParse({ valid: many(8, true) }).success).toBe(true);
    expect(swipeSortCard.response.safeParse({ valid: many(9, true) }).success).toBe(false);
    expect(eventLoopCard.response.safeParse({ lanes: many(5, 'sync') }).success).toBe(true);
    expect(eventLoopCard.response.safeParse({ lanes: many(6, 'sync') }).success).toBe(false);
    const ids = (n: number) => Array.from({ length: n }, (_, i) => String(i));
    expect(regexCard.response.safeParse({ matches: ids(8) }).success).toBe(true);
    expect(regexCard.response.safeParse({ matches: ids(9) }).success).toBe(false);
  });

  it('counts days from 2026-12-01 IST and rotates without repeating', () => {
    expect(puzzleNumber(playDay(new Date('2026-12-01T00:30:00+05:30')))).toBe(1);
    expect(puzzleNumber(playDay(new Date('2026-11-30T23:59:00+05:30')))).toBe(1);
    expect(puzzleNumber(playDay(new Date('2027-04-21T12:00:00+05:30')))).toBe(142);
    const n = PREDICT_ITEMS.filter((i) => i.oneShot).length;
    const round = Array.from({ length: n }, (_, i) => itemRefFor(i + 1));
    expect(new Set(round).size).toBe(n);
    expect(itemRefFor(1)).toBe(itemRefFor(1));
  });
});
