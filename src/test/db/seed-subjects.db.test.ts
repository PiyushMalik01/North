import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { subjects } from '../../../prisma/seeds/data/subjects';
import { seedSkills } from '../../../prisma/seeds/skills';
import { seedQuestions } from '../../../prisma/seeds/questions';
import { seedSubjects } from '../../../prisma/seeds/subjects';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';

vi.spyOn(console, 'log').mockImplementation(() => {});

async function webCounts() {
  const where = { skill: { tree: { slug: PRIMARY_TREE_SLUG } } };
  return Promise.all([
    prisma.skillNode.count({ where: { tree: { slug: PRIMARY_TREE_SLUG } } }),
    prisma.skillPrerequisite.count({ where: { skill: { tree: { slug: PRIMARY_TREE_SLUG } } } }),
    prisma.question.count({ where }),
    prisma.assessment.count({ where: { skill: { tree: { slug: PRIMARY_TREE_SLUG } } } }),
  ]);
}

describe('subject seed', () => {
  it('writes the dsa tree twice with the same rows and leaves the web tree alone', async () => {
    await seedSkills(prisma);
    await seedQuestions(prisma);
    const web = await webCounts();
    const dsa = subjects.find((s) => s.slug === 'dsa')!;
    const topics = dsa.units.flatMap((u) => u.topics);

    await seedSubjects(prisma);
    const snapshot = async () => ({
      nodes: await prisma.skillNode.count({ where: { tree: { slug: 'dsa' } } }),
      questions: await prisma.question.count({ where: { skill: { tree: { slug: 'dsa' } } } }),
      tests: await prisma.assessment.count({ where: { skill: { tree: { slug: 'dsa' } } } }),
      edges: await prisma.skillPrerequisite.count({ where: { skill: { tree: { slug: 'dsa' } } } }),
    });
    const first = await snapshot();
    await seedSubjects(prisma);
    expect(await snapshot()).toEqual(first);

    const trees = await prisma.skillTree.findMany({ where: { slug: 'dsa' } });
    expect(trees).toHaveLength(1);
    expect(trees[0]).toMatchObject({ kind: 'SUBJECT', ownerType: 'PLATFORM' });
    expect(first.nodes).toBe(6);
    expect(await prisma.skillBranch.count({ where: { tree: { slug: 'dsa' } } })).toBe(2);

    const byKind = async (kind: 'QUIZ' | 'RAPID_FIRE' | 'REASONING', practice: boolean) =>
      prisma.question.count({ where: { skill: { tree: { slug: 'dsa' } }, kind, practice } });
    expect(await byKind('QUIZ', false)).toBe(6 * 6);
    expect(await byKind('RAPID_FIRE', false)).toBe(6 * 6);
    expect(await byKind('REASONING', false)).toBe(6 * 2);
    expect(await byKind('QUIZ', true)).toBe(6 * 3);
    expect(await byKind('RAPID_FIRE', true)).toBe(6 * 3);
    expect(first.questions).toBe(topics.length * 20);

    const tests = await prisma.assessment.findMany({
      where: { skill: { tree: { slug: 'dsa' } } },
      include: { sections: true },
    });
    expect(tests).toHaveLength(6);
    for (const test of tests) expect(test.sections).toHaveLength(DEFAULT_SECTIONS.length);

    expect(await webCounts()).toEqual(web);
    const content = await prisma.learningContent.count({ where: { skill: { tree: { slug: 'dsa' } } } });
    expect(content).toBe(0);
  });
});
