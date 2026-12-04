import { describe, expect, it } from 'vitest';
import vm from 'node:vm';
import { curriculum } from '../../../prisma/seeds/data/curriculum';
import { DUET_ITEMS, STITCH_ITEMS } from './items';

const slugs = new Set(curriculum.map((s) => s.slug));
const ascii = (v: unknown) => /^[\x09\x0a\x20-\x7e]*$/.test(JSON.stringify(v).replace(/\\n/g, ' '));
const parses = (code: string) => {
  try {
    new vm.Script(`async function wrap() {\n${code}\n}`);
    return true;
  } catch {
    return false;
  }
};

describe('duet items', () => {
  it('has at least 10 with unique keys', () => {
    expect(DUET_ITEMS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(DUET_ITEMS.map((i) => i.key)).size).toBe(DUET_ITEMS.length);
  });

  it.each(DUET_ITEMS.map((i) => [i.key, i] as const))('%s is well formed', (_, item) => {
    expect(slugs.has(item.skill)).toBe(true);
    expect(item.task).not.toContain('\n');
    for (const code of [item.a, item.b]) {
      expect(code.split('\n').length).toBeLessThanOrEqual(12);
      expect(parses(code)).toBe(true);
    }
    expect(item.a).not.toBe(item.b);
    expect(['a', 'b']).toContain(item.merge);
    expect(new Set(item.reasons).size).toBe(3);
    expect([0, 1, 2]).toContain(item.reason);
    expect(item.explanation.split(/(?<=[.!?])\s+/)).toHaveLength(2);
    expect(ascii(item)).toBe(true);
  });
});

describe('stitch items', () => {
  it('has at least 10 with unique keys', () => {
    expect(STITCH_ITEMS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(STITCH_ITEMS.map((i) => i.key)).size).toBe(STITCH_ITEMS.length);
  });

  it.each(STITCH_ITEMS.map((i) => [i.key, i] as const))('%s is well formed', (_, item) => {
    expect(slugs.has(item.skill)).toBe(true);
    expect(item.replies).toHaveLength(4);
    expect(new Set(item.replies).size).toBe(4);
    expect([0, 1, 2, 3]).toContain(item.correct);
    expect(item.rubric.length).toBeGreaterThanOrEqual(2);
    expect(item.rubric.length).toBeLessThanOrEqual(3);
    expect(item.take.length).toBeGreaterThan(20);
    expect(ascii(item)).toBe(true);
  });

  it.each(STITCH_ITEMS.map((i) => [i.key, i] as const))('%s: the correct reply is not the longest or an outlier', (_, item) => {
    const lens = item.replies.map((r) => r.length);
    const right = lens[item.correct];
    const others = lens.filter((_, i) => i !== item.correct);
    const mean = others.reduce((a, b) => a + b, 0) / others.length;
    expect(right).toBeLessThan(Math.max(...others));
    expect(Math.abs(right - mean)).toBeLessThanOrEqual(mean * 0.25);
  });

  it('puts the correct reply in more than one position', () => {
    expect(new Set(STITCH_ITEMS.map((i) => i.correct)).size).toBe(4);
  });
});

describe('em dash', () => {
  it('is nowhere in the new items', () => {
    expect(JSON.stringify([DUET_ITEMS, STITCH_ITEMS])).not.toContain(String.fromCharCode(0x2014));
  });
});
