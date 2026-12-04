import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { subjects } from '../../../prisma/seeds/data/subjects';
import { seedSkills } from '../../../prisma/seeds/skills';
import { seedQuestions } from '../../../prisma/seeds/questions';
import { seedSubjects } from '../../../prisma/seeds/subjects';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';

vi.spyOn(console, 'log').mockImplementation(() => {});

async function webSnapshot() {
  const tree = { slug: PRIMARY_TREE_SLUG };
  const skill = { skill: { tree } };
  return {
    tree: await prisma.skillTree.findUnique({
      where: tree,
      select: { id: true, slug: true, name: true, published: true },
    }),
    nodes: await prisma.skillNode.findMany({
      where: { tree },
      select: { id: true, slug: true, name: true, retiredAt: true },
      orderBy: { id: 'asc' },
    }),
    questions: await prisma.question.findMany({
      where: skill,
      select: { key: true, prompt: true, practice: true, retiredAt: true, skillId: true },
      orderBy: { key: 'asc' },
    }),
    sections: await prisma.assessmentSection.findMany({
      where: { assessment: skill },
      orderBy: { id: 'asc' },
    }),
  };
}

const kinds = ['QUIZ', 'RAPID_FIRE', 'REASONING'] as const;

describe('subject seed', () => {
  it('writes every subject twice with the same rows and leaves the web tree alone', async () => {
    await seedSkills(prisma);
    await seedQuestions(prisma);
    const web = await webSnapshot();

    await seedSubjects(prisma);
    const counts = async (slug: string) => ({
      nodes: await prisma.skillNode.count({ where: { tree: { slug } } }),
      questions: await prisma.question.count({ where: { skill: { tree: { slug } } } }),
      tests: await prisma.assessment.count({ where: { skill: { tree: { slug } } } }),
      edges: await prisma.skillPrerequisite.count({ where: { skill: { tree: { slug } } } }),
    });
    const first = await Promise.all(subjects.map((s) => counts(s.slug)));
    await seedSubjects(prisma);

    for (const [i, subject] of subjects.entries()) {
      const slug = subject.slug;
      const topics = subject.units.flatMap((u) => u.topics);
      expect(await counts(slug), slug).toEqual(first[i]);
      expect(await prisma.skillTree.findMany({ where: { slug } }), slug).toHaveLength(1);
      expect(await prisma.skillTree.findUnique({ where: { slug } }), slug).toMatchObject({
        kind: 'SUBJECT',
        ownerType: 'PLATFORM',
      });
      expect(first[i].nodes, slug).toBe(topics.length);
      for (const kind of kinds) {
        for (const practice of [false, true]) {
          const expected = topics.reduce((n, t) => {
            if (kind === 'REASONING') return n + (practice ? 0 : t.reasoning.length);
            return n + (practice ? t.practice : t.choice).filter((q) => q.kind === kind).length;
          }, 0);
          const actual = await prisma.question.count({ where: { skill: { tree: { slug } }, kind, practice } });
          expect(actual, `${slug} ${kind} practice=${practice}`).toBe(expected);
        }
      }
      const tests = await prisma.assessment.findMany({
        where: { skill: { tree: { slug } } },
        include: { sections: true },
      });
      expect(tests, slug).toHaveLength(topics.length);
      for (const test of tests) expect(test.sections).toHaveLength(DEFAULT_SECTIONS.length);
    }

    expect(await webSnapshot()).toEqual(web);
  });

  it('publishes a fresh tree, keeps an admin unpublish, and keeps an admin retirement', async () => {
    const slug = subjects[0].slug;
    await prisma.skillTree.deleteMany({ where: { slug } });
    await seedSubjects(prisma);
    expect((await prisma.skillTree.findUnique({ where: { slug } }))?.published).toBe(true);

    await prisma.skillTree.update({ where: { slug }, data: { published: false } });
    const node = await prisma.skillNode.findFirstOrThrow({ where: { tree: { slug } } });
    await prisma.skillNode.update({ where: { id: node.id }, data: { retiredAt: new Date() } });
    await seedSubjects(prisma);
    expect((await prisma.skillTree.findUnique({ where: { slug } }))?.published).toBe(false);
    expect((await prisma.skillNode.findUnique({ where: { id: node.id } }))?.retiredAt).not.toBeNull();
  });
});
