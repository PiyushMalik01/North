import { z } from 'zod';
import type { CardDef } from '@/lib/play/cards';
import { balancedSample, finder, openCandidates, passesRound } from '@/lib/play/authored';
import { BIG_O_ITEMS, REGEX_ITEMS, type BigO } from '@/lib/play/items';
import { seeded } from '@/lib/play/rules';
import type { BigOResponse, BigOReveal, RegexResponse, RegexReveal } from '@/lib/play/types';

/** BIG_O and REGEX: the cards that judge a piece of code or a pattern. */

// ── BIG_O ───────────────────────────────────────────────────────────────────

const bigOItem = finder(BIG_O_ITEMS);
const BIG_O_OPTIONS: BigO[] = ['O(n)', 'O(n log n)', 'O(n^2)'];

export const bigOCard: CardDef<BigOResponse> = {
  xp: 3,
  response: z.object({ choice: z.number().int().min(0).max(9).nullable() }),
  candidates: (learner) => openCandidates(BIG_O_ITEMS, learner),
  async build(items) {
    return items.map(({ ref }) => {
      const item = bigOItem(ref);
      const key: BigOReveal = {
        answerIndex: BIG_O_OPTIONS.indexOf(item.answer),
        answer: item.answer,
        explanation: item.explanation,
      };
      return {
        payload: { title: item.title, code: item.code, trace: item.trace, options: BIG_O_OPTIONS },
        answer: { ...key },
        windowMs: 12_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as BigOReveal; // written by `build` above
    return { correct: response.choice === key.answerIndex, reveal: { ...key } };
  },
};

// ── REGEX ───────────────────────────────────────────────────────────────────

const regexItem = finder(REGEX_ITEMS);
const REGEX_STRINGS = 8;

export const regexCard: CardDef<RegexResponse> = {
  xp: 3,
  response: z.object({ matches: z.array(z.string().max(8)).max(REGEX_STRINGS) }),
  candidates: (learner) => openCandidates(REGEX_ITEMS, learner),
  async build(items) {
    return items.map(({ ref, variant }) => {
      const item = regexItem(ref);
      const sample = balancedSample(
        item.strings.filter((s) => s.match),
        item.strings.filter((s) => !s.match),
        REGEX_STRINGS,
        seeded(variant)
      ).map((s, i) => ({ id: String(i), ...s }));
      const key: RegexReveal = {
        strings: sample.map(({ id, match }) => ({ id, match })),
        explanation: item.explanation,
      };
      return {
        payload: {
          label: item.label,
          pattern: item.pattern,
          flags: item.flags,
          strings: sample.map(({ id, text }) => ({ id, text })),
        },
        answer: { ...key },
        windowMs: 20_000,
      };
    });
  },
  grade(answer, response) {
    const key = answer as unknown as RegexReveal; // written by `build` above
    const said = new Set(response.matches);
    const right = key.strings.filter((s) => said.has(s.id) === s.match).length;
    return { correct: passesRound(right, key.strings.length), reveal: { ...key } };
  },
};
