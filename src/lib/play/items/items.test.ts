import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { curriculum } from '../../../../prisma/seeds/data/curriculum';
import {
  BIG_O_ITEMS,
  BUG_HUNT_ITEMS,
  EVENT_LOOP_ITEMS,
  PARSONS_ITEMS,
  PREDICT_ITEMS,
  REGEX_ITEMS,
  SWIPE_LINES,
  WAIT_FOR_IT_ITEMS,
} from './index';

const parses = (code: string) => {
  try {
    new vm.Script(code);
    return true;
  } catch {
    return false;
  }
};

describe('all items', () => {
  it('have unique keys', () => {
    const keys = [
      ...PREDICT_ITEMS,
      ...BUG_HUNT_ITEMS,
      ...PARSONS_ITEMS,
      ...WAIT_FOR_IT_ITEMS,
      ...SWIPE_LINES,
      ...EVENT_LOOP_ITEMS,
      ...BIG_O_ITEMS,
      ...REGEX_ITEMS,
    ].map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('name a skill that exists', () => {
    const slugs = new Set(curriculum.map((s) => s.slug));
    const used = [
      ...PREDICT_ITEMS,
      ...BUG_HUNT_ITEMS,
      ...PARSONS_ITEMS,
      ...WAIT_FOR_IT_ITEMS,
      ...EVENT_LOOP_ITEMS,
      ...BIG_O_ITEMS,
      ...REGEX_ITEMS,
    ].map((i) => i.skill);
    expect(used.filter((s) => !slugs.has(s))).toEqual([]);
  });

  it('contain no em dash', () => {
    const dir = __dirname;
    const bad = readdirSync(dir).filter((f) =>
      readFileSync(path.join(dir, f), 'utf8').includes(String.fromCharCode(0x2014))
    );
    expect(bad).toEqual([]);
  });
});

describe('predict items', () => {
  it('has 30 items, at least 14 one-shot', () => {
    expect(PREDICT_ITEMS).toHaveLength(30);
    expect(PREDICT_ITEMS.filter((i) => i.oneShot).length).toBeGreaterThanOrEqual(14);
  });

  it.each(PREDICT_ITEMS.map((i) => [i.key, i] as const))('%s is well formed', (_, item) => {
    expect(item.variants.length).toBeGreaterThanOrEqual(3);
    expect(item.hints).toHaveLength(3);
    const outputs = item.variants.map((v) => v.output);
    expect(new Set(outputs).size).toBe(outputs.length);
    for (const v of item.variants) {
      expect(new Set(v.options).size).toBe(4);
      expect(v.options.filter((o) => o === v.output)).toHaveLength(1);
      expect(v.code.split('\n').length).toBeGreaterThanOrEqual(3);
      expect(v.code.split('\n').length).toBeLessThanOrEqual(12);
      if (item.oneShot) {
        expect(v.output).not.toContain('\n');
        expect(v.output.length).toBeLessThanOrEqual(24);
      }
    }
  });
});

describe('bug hunt items', () => {
  it('has 12 items', () => expect(BUG_HUNT_ITEMS).toHaveLength(12));

  it.each(BUG_HUNT_ITEMS.map((i) => [i.key, i] as const))('%s has one buggy line', (_, item) => {
    expect(item.lines.length).toBeGreaterThanOrEqual(5);
    expect(item.lines.length).toBeLessThanOrEqual(12);
    expect(item.bugLine).toBeGreaterThanOrEqual(0);
    expect(item.bugLine).toBeLessThan(item.lines.length);
    expect(item.fixedLine).not.toBe(item.lines[item.bugLine]);
    const fixed = item.lines.map((l, i) => (i === item.bugLine ? item.fixedLine : l)).join('\n');
    expect(parses(item.lines.join('\n'))).toBe(true);
    expect(parses(fixed)).toBe(true);
  });
});

describe('parsons items', () => {
  it('has 10 items', () => expect(PARSONS_ITEMS).toHaveLength(10));

  it.each(PARSONS_ITEMS.map((i) => [i.key, i] as const))('%s has valid orders', (_, item) => {
    const n = item.lines.length;
    expect(n).toBeGreaterThanOrEqual(5);
    expect(n).toBeLessThanOrEqual(8);
    expect(item.lines).not.toContain(item.distractor);
    expect(item.twin).toBeGreaterThanOrEqual(0);
    expect(item.twin).toBeLessThan(n);
    const twinned = item.lines.map((l, i) => (i === item.twin ? item.distractor : l)).join('\n');
    expect(parses(twinned)).toBe(true);
    expect(item.accepted[0]).toEqual(Array.from({ length: n }, (_, i) => i));
    for (const order of item.accepted) {
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(parses(order.map((i) => item.lines[i]).join('\n'))).toBe(true);
    }
  });
});

describe('wait for it items', () => {
  it('has 6 pairs of two', () => {
    expect(WAIT_FOR_IT_ITEMS).toHaveLength(12);
    const pairs = new Set(WAIT_FOR_IT_ITEMS.map((i) => i.pair));
    expect(pairs.size).toBe(6);
    for (const pair of pairs) {
      const items = WAIT_FOR_IT_ITEMS.filter((i) => i.pair === pair);
      expect(items, pair).toHaveLength(2);
      expect(
        items.filter((i) => i.breaks),
        pair
      ).toHaveLength(1);
      const [a, b] = items;
      expect(a.code).not.toBe(b.code);
      // The deciding line is on screen, so the two of a pair must not look the same.
      expect(a.code.slice(0, a.freezeAt), pair).not.toBe(b.code.slice(0, b.freezeAt));
    }
  });

  it('freezes inside the code', () => {
    for (const i of WAIT_FOR_IT_ITEMS) {
      expect(i.freezeAt, i.key).toBeGreaterThan(0);
      // The deciding line may be the last one, so the freeze can be the end of the code.
      expect(i.freezeAt, i.key).toBeLessThanOrEqual(i.code.length);
    }
  });
});

describe('swipe lines', () => {
  it('has 24 lines, half valid', () => {
    expect(SWIPE_LINES).toHaveLength(24);
    expect(SWIPE_LINES.filter((l) => l.valid)).toHaveLength(12);
  });

  it('marks each line as the parser sees it, in sloppy and in strict mode', () => {
    expect(SWIPE_LINES.filter((l) => parses(l.code) !== l.valid).map((l) => l.code)).toEqual([]);
    expect(
      SWIPE_LINES.filter((l) => parses(`'use strict'; ${l.code}`) !== l.valid).map((l) => l.code)
    ).toEqual([]);
  });

  it('keeps every line to one line', () => {
    for (const l of SWIPE_LINES) expect(l.code).not.toContain('\n');
  });
});

describe('event loop items', () => {
  it('has 6 items with 5 to 8 calls', () => {
    expect(EVENT_LOOP_ITEMS).toHaveLength(6);
    for (const i of EVENT_LOOP_ITEMS) {
      expect(i.calls.length).toBeGreaterThanOrEqual(5);
      expect(i.calls.length).toBeLessThanOrEqual(8);
      expect(i.logOrder.length, i.key).toBe(i.calls.length);
    }
  });
});

/** Runs the item's function on an array of 8 distinct numbers and lists the indexes it reads, in order. */
function readIndexes(code: string): number[] {
  const name = /function (\w+)/.exec(code)?.[1] ?? '';
  const fn = new Function(`${code}\nreturn ${name};`)() as (arr: number[]) => unknown;
  const seen: number[] = [];
  const arr = new Proxy([1, 2, 3, 4, 5, 6, 7, 8], {
    get(target, key, receiver) {
      if (typeof key === 'string' && /^\d+$/.test(key)) seen.push(Number(key));
      return Reflect.get(target, key, receiver);
    },
  });
  fn(arr);
  return seen;
}

describe('big-O items', () => {
  it('has 8 items with a mix of answers', () => {
    expect(BIG_O_ITEMS).toHaveLength(8);
    expect(new Set(BIG_O_ITEMS.map((i) => i.answer)).size).toBe(3);
  });

  it.each(BIG_O_ITEMS.map((i) => [i.key, i] as const))('%s has a true trace', (_, item) => {
    for (const step of item.trace) {
      expect(step.length).toBeGreaterThanOrEqual(1);
      expect(step.length).toBeLessThanOrEqual(2);
      for (const idx of step) {
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThanOrEqual(7);
      }
    }
    expect(item.trace.flat()).toEqual(readIndexes(item.code));
  });
});

describe('regex items', () => {
  it('has 3 items, the first is the PIN code', () => {
    expect(REGEX_ITEMS).toHaveLength(3);
    expect(REGEX_ITEMS[0].pattern).toBe('^[1-9]\\d{5}$');
  });

  it.each(REGEX_ITEMS.map((i) => [i.key, i] as const))('%s matches what it says', (_, item) => {
    expect(item.strings).toHaveLength(16);
    expect(item.strings.filter((s) => s.match)).toHaveLength(8);
    const re = new RegExp(item.pattern, item.flags);
    expect(item.strings.filter((s) => re.test(s.text) !== s.match).map((s) => s.text)).toEqual([]);
  });
});
