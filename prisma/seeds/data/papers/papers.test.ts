import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { papers } from './index';
import { PAPER_SHAPE, type SeedPaperChoice, type SeedPaperWritten } from './types';
import { subjects } from '../subjects/index';

const normalise = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();
const words = (text: string) => text.trim().split(/\s+/).length;

/** Every string of a paper, for the character and wording checks. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function bankPrompts(subjectSlug: string): Set<string> {
  const subject = subjects.find((s) => s.slug === subjectSlug);
  const topics = subject ? subject.units.flatMap((u) => u.topics) : [];
  return new Set(topics.flatMap((t) => [...t.choice, ...t.practice, ...t.reasoning]).map((q) => normalise(q.prompt)));
}

it('has papers with unique slugs', () => {
  expect(papers.length).toBeGreaterThan(0);
  expect(new Set(papers.map((p) => p.slug)).size).toBe(papers.length);
  expect(new Set(papers.map((p) => p.subject)).size, 'one paper per subject').toBe(papers.length);
});

it('has one file per registered paper and nothing else', () => {
  const extra = new Set(['index.ts', 'types.ts', 'papers.test.ts', 'README.md']);
  const files = readdirSync(__dirname).filter((f) => !extra.has(f));
  expect(files.sort()).toEqual(papers.map((p) => `${p.subject}.ts`).sort());
});

it('never repeats a prompt across papers', () => {
  const prompts = papers.flatMap((p) => p.questions.map((q) => normalise(q.prompt)));
  expect(new Set(prompts).size).toBe(prompts.length);
});

describe.each(papers.map((p) => [p.slug, p] as const))('paper %s', (_slug, paper) => {
  const subject = subjects.find((s) => s.slug === paper.subject);
  const topicSlugs = (subject ? subject.units.flatMap((u) => u.topics) : []).map((t) => t.slug);
  const choice = paper.questions.filter((q): q is SeedPaperChoice => q.kind === 'CHOICE');
  const written = paper.questions.filter((q): q is SeedPaperWritten => q.kind === 'WRITTEN');

  it('names a registered subject, slug and title', () => {
    expect(subject, `subject ${paper.subject} is not registered`).toBeDefined();
    expect(paper.slug).toBe(`${paper.subject}-practice-1`);
    expect(paper.title).toBe(`North practice paper: ${subject?.name}`);
  });

  it('has the required shape and 40 marks', () => {
    expect(choice).toHaveLength(PAPER_SHAPE.choice);
    expect(written).toHaveLength(PAPER_SHAPE.written);
    expect(paper.questions).toHaveLength(PAPER_SHAPE.choice + PAPER_SHAPE.written);
    for (const q of choice) expect(q.marks).toBe(PAPER_SHAPE.choiceMarks);
    for (const q of written) expect(q.marks).toBe(PAPER_SHAPE.writtenMarks);
    expect(paper.questions.reduce((n, q) => n + q.marks, 0)).toBe(40);
    expect(paper.minutes).toBe(PAPER_SHAPE.minutes);
    const lastChoice = paper.questions.map((q) => q.kind).lastIndexOf('CHOICE');
    expect(lastChoice, 'choice questions come first').toBe(PAPER_SHAPE.choice - 1);
  });

  it('uses only topics of the subject, each two to four times', () => {
    for (const q of paper.questions) expect(topicSlugs, q.prompt.slice(0, 40)).toContain(q.topic);
    for (const slug of topicSlugs) {
      const n = paper.questions.filter((q) => q.topic === slug).length;
      expect(n, `topic ${slug}`).toBeGreaterThanOrEqual(2);
      expect(n, `topic ${slug}`).toBeLessThanOrEqual(4);
    }
  });

  it('has well-formed choice questions', () => {
    choice.forEach((q, i) => {
      const id = `Q${i + 1}`;
      expect(q.prompt.trim(), id).not.toBe('');
      expect(q.options, id).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.trim())).size, `${id} options are not distinct`).toBe(4);
      for (const o of q.options) {
        expect(o.trim(), id).not.toBe('');
        expect(/(all|none) of the above/i.test(o), `${id} uses all/none of the above`).toBe(false);
      }
      expect([0, 1, 2, 3], id).toContain(q.answer);
      expect(q.explanation.trim(), id).not.toBe('');
    });
  });

  it('does not let length or backticks give the answer away', () => {
    let uniquelyLongest = 0;
    choice.forEach((q, i) => {
      const lengths = q.options.map((o) => o.length);
      const keyed = lengths[q.answer];
      const others = lengths.filter((_, j) => j !== q.answer);
      if (others.every((n) => n < keyed)) uniquelyLongest += 1;
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect.soft(keyed / mean, `Q${i + 1} keyed option is too long`).toBeLessThanOrEqual(1.4);
      if (q.options[q.answer].includes('`')) {
        const rest = q.options.filter((_, j) => j !== q.answer);
        expect(rest.some((o) => o.includes('`')), `Q${i + 1} only the keyed option uses backticks`).toBe(true);
      }
    });
    expect(uniquelyLongest).toBeLessThanOrEqual(choice.length * 0.35);
  });

  it('spreads the correct position over 0 to 3, at most five times each', () => {
    const counts = [0, 0, 0, 0];
    for (const q of choice) counts[q.answer] += 1;
    for (const n of counts) expect(n).toBeGreaterThanOrEqual(1);
    expect(Math.max(...counts)).toBeLessThanOrEqual(5);
  });

  it('has written questions with a rubric and a model answer of 80 to 200 words', () => {
    written.forEach((q, i) => {
      const id = `Q${PAPER_SHAPE.choice + i + 1}`;
      expect(q.prompt.trim(), id).not.toBe('');
      expect(q.rubric.length, id).toBeGreaterThanOrEqual(3);
      expect(q.rubric.length, id).toBeLessThanOrEqual(5);
      for (const point of q.rubric) expect(point.trim(), id).not.toBe('');
      expect(words(q.modelAnswer), `${id} model answer words`).toBeGreaterThanOrEqual(80);
      expect(words(q.modelAnswer), `${id} model answer words`).toBeLessThanOrEqual(200);
    });
  });

  it('does not copy a question of the subject bank', () => {
    const bank = bankPrompts(paper.subject);
    expect(bank.size).toBeGreaterThan(0);
    for (const q of paper.questions) expect(bank.has(normalise(q.prompt)), q.prompt.slice(0, 50)).toBe(false);
  });

  it('uses only ASCII', () => {
    for (const text of strings(paper)) expect(/[^\x00-\x7F]/.test(text), text.slice(0, 50)).toBe(false);
  });

  it('names no college, university, exam year or previous year paper', () => {
    const texts = [paper.title, ...paper.questions.map((q) => q.prompt)];
    for (const text of texts) {
      expect(/\b(college|university)\b/i.test(text), text.slice(0, 50)).toBe(false);
      expect(/\b(199\d|20\d\d)\b/.test(text), text.slice(0, 50)).toBe(false);
      expect(/previous[\s-]+year/i.test(text), text.slice(0, 50)).toBe(false);
    }
  });
});
