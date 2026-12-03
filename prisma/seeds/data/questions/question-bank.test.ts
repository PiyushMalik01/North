import { describe, expect, it } from 'vitest';
import { curriculum } from '../curriculum';
import { questionBank } from './index';

const slugs = curriculum.map((skill) => skill.slug);

describe('question bank', () => {
  it('has exactly one set per curriculum skill, in curriculum order', () => {
    expect(questionBank.map((set) => set.skill)).toEqual(slugs);
  });

  it('uses unique keys that start with the skill slug', () => {
    const seen = new Set<string>();
    for (const set of questionBank) {
      const keys = [...set.choice.map((q) => q.key), ...set.reasoning.map((q) => q.key)];
      for (const key of keys) {
        expect(key.startsWith(`${set.skill}:`), key).toBe(true);
        expect(seen.has(key), `duplicate key ${key}`).toBe(false);
        seen.add(key);
      }
    }
  });

  it('numbers choice and reasoning keys without gaps', () => {
    for (const set of questionBank) {
      const pad = (n: number) => String(n + 1).padStart(2, '0');
      set.choice.forEach((q, i) => {
        expect(q.key).toMatch(new RegExp(`^${set.skill}:q\\d{2}$`));
        expect(q.key).toBe(`${set.skill}:q${pad(i)}`);
      });
      set.reasoning.forEach((q, i) => {
        expect(q.key).toMatch(new RegExp(`^${set.skill}:r\\d{2}$`));
        expect(q.key).toBe(`${set.skill}:r${pad(i)}`);
      });
    }
  });

  it('does not let length give the answer away', () => {
    let uniquelyLongest = 0;
    for (const set of questionBank) {
      for (const q of set.choice) {
        const lengths = q.options.map((o) => o.length);
        const keyed = lengths[q.answer];
        const others = lengths.filter((_, i) => i !== q.answer);
        if (others.every((n) => n < keyed)) uniquelyLongest += 1;
        const mean = others.reduce((a, b) => a + b, 0) / others.length;
        expect(keyed / mean, `${q.key} keyed option is too long`).toBeLessThanOrEqual(1.4);
      }
    }
    expect(uniquelyLongest).toBeLessThanOrEqual(90);
  });

  it('does not make code formatting the giveaway', () => {
    for (const set of questionBank) {
      for (const q of set.choice) {
        if (!q.options[q.answer].includes('`')) continue;
        const others = q.options.filter((_, i) => i !== q.answer);
        expect(
          others.some((o) => o.includes('`')),
          `${q.key} only the keyed option uses backticks`
        ).toBe(true);
      }
    }
  });

  describe.each(questionBank.map((set) => [set.skill, set] as const))('%s', (_slug, set) => {
    it('has enough questions of each kind', () => {
      expect(set.choice.filter((q) => q.kind === 'QUIZ').length).toBeGreaterThanOrEqual(6);
      expect(set.choice.filter((q) => q.kind === 'RAPID_FIRE').length).toBeGreaterThanOrEqual(6);
      expect(set.reasoning.length).toBeGreaterThanOrEqual(2);
    });

    it('has well-formed choice questions', () => {
      for (const q of set.choice) {
        expect(q.prompt.trim(), q.key).not.toBe('');
        expect(q.options, q.key).toHaveLength(4);
        for (const option of q.options) expect(option.trim(), q.key).not.toBe('');
        expect(new Set(q.options.map((o) => o.trim())).size, q.key).toBe(4);
        expect([0, 1, 2, 3], q.key).toContain(q.answer);
        expect(q.explanation.trim(), q.key).not.toBe('');
      }
    });

    it('has reasoning questions with a 3 to 5 point rubric', () => {
      for (const q of set.reasoning) {
        expect(q.prompt.trim(), q.key).not.toBe('');
        expect(q.rubric.length, q.key).toBeGreaterThanOrEqual(3);
        expect(q.rubric.length, q.key).toBeLessThanOrEqual(5);
        for (const point of q.rubric) expect(point.trim(), q.key).not.toBe('');
      }
    });

    it('does not put the answer in the same position for more than half the questions', () => {
      const counts = [0, 0, 0, 0];
      for (const q of set.choice) counts[q.answer] += 1;
      expect(Math.max(...counts)).toBeLessThanOrEqual(set.choice.length / 2);
    });

    it('contains no em dash', () => {
      expect(JSON.stringify(set)).not.toContain(String.fromCharCode(8212));
    });
  });
});
