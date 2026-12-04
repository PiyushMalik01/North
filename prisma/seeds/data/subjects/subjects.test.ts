import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { subjects } from './index';
import { TOPIC_COUNTS, type SubjectData } from './types';
import type { SeedChoiceQuestion } from '../questions/types';

const normalise = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();

function checkWellFormed(questions: SeedChoiceQuestion[]) {
  for (const q of questions) {
    expect(q.prompt.trim(), q.key).not.toBe('');
    expect(q.options, q.key).toHaveLength(4);
    for (const option of q.options) expect(option.trim(), q.key).not.toBe('');
    expect(new Set(q.options.map((o) => o.trim())).size, `${q.key} options are not distinct`).toBe(4);
    expect([0, 1, 2, 3], q.key).toContain(q.answer);
    expect(q.explanation.trim(), q.key).not.toBe('');
    for (const option of q.options) {
      expect(/(all|none) of the above/i.test(option), `${q.key} uses all/none of the above`).toBe(false);
    }
  }
}

/** Same guard as the web question bank. Returns how many keyed options are uniquely longest. */
function checkLengthLeak(questions: SeedChoiceQuestion[]): number {
  let uniquelyLongest = 0;
  for (const q of questions) {
    const lengths = q.options.map((o) => o.length);
    const keyed = lengths[q.answer];
    const others = lengths.filter((_, i) => i !== q.answer);
    if (others.every((n) => n < keyed)) uniquelyLongest += 1;
    const mean = others.reduce((a, b) => a + b, 0) / others.length;
    expect.soft(keyed / mean, `${q.key} keyed option is too long`).toBeLessThanOrEqual(1.4);
  }
  return uniquelyLongest;
}

function checkCodeFormatLeak(questions: SeedChoiceQuestion[]) {
  for (const q of questions) {
    if (!q.options[q.answer].includes('`')) continue;
    const others = q.options.filter((_, i) => i !== q.answer);
    expect(others.some((o) => o.includes('`')), `${q.key} only the keyed option uses backticks`).toBe(true);
  }
}

function hasCycle(edges: Map<string, string[]>): boolean {
  const state = new Map<string, 1 | 2>();
  const visit = (slug: string): boolean => {
    if (state.get(slug) === 2) return false;
    if (state.get(slug) === 1) return true;
    state.set(slug, 1);
    const cyclic = (edges.get(slug) ?? []).some(visit);
    state.set(slug, 2);
    return cyclic;
  };
  return [...edges.keys()].some(visit);
}

function allQuestions(subject: SubjectData) {
  return subject.units.flatMap((u) => u.topics).flatMap((t) => [...t.choice, ...t.practice]);
}

it('has at least one subject, with unique slugs', () => {
  expect(subjects.length).toBeGreaterThan(0);
  expect(new Set(subjects.map((s) => s.slug)).size).toBe(subjects.length);
});

it('registers every subject folder', () => {
  const folders = readdirSync(__dirname, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  expect(folders.sort()).toEqual(subjects.map((s) => s.slug).sort());
});

describe.each(subjects.map((s) => [s.slug, s] as const))('subject %s', (_slug, subject) => {
  const topics = subject.units.flatMap((u) => u.topics);

  it('has units with topics and unique topic slugs', () => {
    expect(subject.units.length).toBeGreaterThan(0);
    for (const unit of subject.units) expect(unit.topics.length, unit.name).toBeGreaterThan(0);
    expect(new Set(topics.map((t) => t.slug)).size).toBe(topics.length);
    expect(new Set(subject.units.map((u) => u.name)).size).toBe(subject.units.length);
  });

  it('uses only ASCII and no em dash', () => {
    const json = JSON.stringify(subject);
    expect(json).not.toContain(String.fromCharCode(8212));
    expect(/[^\x00-\x7F]/.test(json)).toBe(false);
  });

  it('has prerequisites inside the subject and no cycle', () => {
    const slugs = new Set(topics.map((t) => t.slug));
    const edges = new Map<string, string[]>();
    for (const t of topics) {
      for (const p of t.prerequisites) {
        expect(slugs.has(p), `${t.slug} lists unknown prerequisite ${p}`).toBe(true);
        expect(p, `${t.slug} lists itself`).not.toBe(t.slug);
      }
      edges.set(t.slug, t.prerequisites);
    }
    expect(hasCycle(edges)).toBe(false);
  });

  it('has unique keys and no duplicate prompts', () => {
    const questions = [...topics.flatMap((t) => t.reasoning), ...allQuestions(subject)];
    const keys = questions.map((q) => q.key);
    expect(new Set(keys).size).toBe(keys.length);
    const prompts = questions.map((q) => normalise(q.prompt));
    expect(new Set(prompts).size, 'duplicate prompt in the subject').toBe(prompts.length);
  });

  it('does not let length or code formatting give the answer away', () => {
    const questions = allQuestions(subject);
    expect(checkLengthLeak(questions)).toBeLessThanOrEqual(questions.length * 0.35);
    checkCodeFormatLeak(questions);
  });

  describe.each(topics.map((t) => [t.slug, t] as const))('topic %s', (_t, topic) => {
    const prefix = `${subject.slug}:${topic.slug}:`;
    const pad = (n: number) => String(n + 1).padStart(2, '0');

    it('has the required fields and 5 to 7 syllabus bullets', () => {
      for (const text of [topic.name, topic.description, topic.whyNow]) expect(text.trim()).not.toBe('');
      expect(topic.estimatedHours).toBeGreaterThan(0);
      expect(topic.syllabus.length).toBeGreaterThanOrEqual(5);
      expect(topic.syllabus.length).toBeLessThanOrEqual(7);
      expect(new Set(topic.syllabus).size).toBe(topic.syllabus.length);
    });

    it('has exactly the required counts of each kind', () => {
      const count = (qs: SeedChoiceQuestion[], kind: string) => qs.filter((q) => q.kind === kind).length;
      expect(count(topic.choice, 'QUIZ')).toBe(TOPIC_COUNTS.quiz);
      expect(count(topic.choice, 'RAPID_FIRE')).toBe(TOPIC_COUNTS.rapidFire);
      expect(topic.choice).toHaveLength(TOPIC_COUNTS.quiz + TOPIC_COUNTS.rapidFire);
      expect(topic.reasoning).toHaveLength(TOPIC_COUNTS.reasoning);
      expect(count(topic.practice, 'QUIZ')).toBe(TOPIC_COUNTS.practiceQuiz);
      expect(count(topic.practice, 'RAPID_FIRE')).toBe(TOPIC_COUNTS.practiceRapidFire);
    });

    it('numbers keys with the tree and topic prefix, without gaps', () => {
      topic.choice.forEach((q, i) => expect(q.key).toBe(`${prefix}q${pad(i)}`));
      topic.reasoning.forEach((q, i) => expect(q.key).toBe(`${prefix}r${pad(i)}`));
      topic.practice.forEach((q, i) => expect(q.key).toBe(`${prefix}p${pad(i)}`));
    });

    it('has well-formed choice questions', () => {
      checkWellFormed(topic.choice);
      checkWellFormed(topic.practice);
    });

    it('spreads the correct answer over positions 0 to 3', () => {
      for (const set of [topic.choice, topic.practice]) {
        const counts = [0, 0, 0, 0];
        for (const q of set) counts[q.answer] += 1;
        expect(Math.max(...counts)).toBeLessThanOrEqual(set.length / 2);
      }
      expect(new Set(topic.choice.map((q) => q.answer)).size, 'test bank uses fewer than 4 positions').toBe(4);
    });

    it('has reasoning questions with a 3 to 5 point rubric', () => {
      for (const q of topic.reasoning) {
        expect(q.prompt.trim(), q.key).not.toBe('');
        expect(q.rubric.length, q.key).toBeGreaterThanOrEqual(3);
        expect(q.rubric.length, q.key).toBeLessThanOrEqual(5);
        for (const point of q.rubric) expect(point.trim(), q.key).not.toBe('');
      }
    });
  });
});
