import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { practiceBank, questionBank } from '../../../prisma/seeds/data/questions';
import { seedSkills } from '../../../prisma/seeds/skills';
import { seedQuestions } from '../../../prisma/seeds/questions';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import { createSkillTree } from '@/test/db/helpers';

vi.spyOn(console, 'log').mockImplementation(() => {});

async function counts() {
  const [questions, tests, sections] = await Promise.all([
    prisma.question.count(),
    prisma.assessment.count({ where: { type: 'SKILL' } }),
    prisma.assessmentSection.count(),
  ]);
  return { questions, tests, sections };
}

describe('question seed', () => {
  it('is stable on a second run and writes well-formed rows', async () => {
    await seedSkills(prisma);
    // A tree with no bank must not be given tests nobody could sit.
    await createSkillTree();
    await seedQuestions(prisma);
    const first = await counts();
    await seedQuestions(prisma);

    const bankCount = questionBank.reduce((n, s) => n + s.choice.length + s.reasoning.length, 0);
    const practiceCount = practiceBank.reduce((n, s) => n + s.choice.length, 0);
    expect(practiceCount).toBe(150);
    expect(await counts()).toEqual(first);
    expect(first).toEqual({
      questions: bankCount + practiceCount,
      tests: questionBank.length,
      sections: questionBank.length * DEFAULT_SECTIONS.length,
    });

    const tests = await prisma.assessment.findMany({
      where: { type: 'SKILL' },
      include: { sections: true },
    });
    for (const test of tests) {
      expect(test.sections).toHaveLength(DEFAULT_SECTIONS.length);
      expect(test.sections.map((s) => s.weight).sort()).toEqual(
        DEFAULT_SECTIONS.map((s) => s.weight).sort()
      );
    }

    expect(await prisma.question.count({ where: { practice: true } })).toBe(150);
    expect(await prisma.question.count({ where: { practice: false } })).toBe(bankCount);
    const bankKeys = questionBank.flatMap((s) => [...s.choice, ...s.reasoning].map((q) => q.key));
    expect(await prisma.question.count({ where: { key: { in: bankKeys }, practice: true } })).toBe(
      0
    );
    for (const set of practiceBank) {
      const perSkill = await prisma.question.count({
        where: { practice: true, skill: { slug: set.skill } },
      });
      expect(perSkill, set.skill).toBe(6);
    }

    const rows = await prisma.question.findMany();
    for (const q of rows) {
      if (q.kind === 'REASONING') {
        expect(q.rubric.length).toBeGreaterThan(0);
        expect(q.answerIndex).toBeNull();
      } else {
        expect(q.options).toHaveLength(4);
        expect(q.answerIndex).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(4);
      }
    }
    // Seeding twice is about 700 upserts: slower than the default limit on a busy machine.
  }, 60_000);
});
