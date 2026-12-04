import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { papers } from '../../../prisma/seeds/data/papers';
import { PAPER_SHAPE } from '../../../prisma/seeds/data/papers/types';
import { seedSubjects } from '../../../prisma/seeds/subjects';
import { seedPapers } from '../../../prisma/seeds/papers';

vi.spyOn(console, 'log').mockImplementation(() => {});

const snapshot = () =>
  prisma.paper.findMany({
    orderBy: { slug: 'asc' },
    select: {
      id: true,
      slug: true,
      published: true,
      source: true,
      year: true,
      tree: { select: { slug: true } },
      questions: {
        orderBy: { position: 'asc' },
        select: { id: true, position: true, kind: true, skillId: true, answerIndex: true, marks: true },
      },
    },
  });

describe('the practice paper seed, on the real data', () => {
  it('writes every paper on its subject, published, tagged, and is a no-op the second time', async () => {
    await seedSubjects(prisma);
    await seedPapers(prisma, papers);
    const first = await snapshot();

    expect(first.map((p) => p.slug)).toEqual(papers.map((p) => p.slug).sort());
    for (const p of first) {
      const data = papers.find((d) => d.slug === p.slug)!;
      expect(p.tree.slug).toBe(data.subject);
      expect(p.published).toBe(true);
      // A North practice paper is never dressed up as a real exam.
      expect(p.source).toBe('NORTH_PRACTICE');
      expect(p.year).toBeNull();
      expect(p.questions).toHaveLength(PAPER_SHAPE.choice + PAPER_SHAPE.written);
      expect(p.questions.every((q) => q.skillId !== null)).toBe(true);
      expect(p.questions.filter((q) => q.kind === 'CHOICE').every((q) => q.answerIndex !== null)).toBe(true);
      expect(p.questions.reduce((n, q) => n + q.marks, 0)).toBe(
        PAPER_SHAPE.choice * PAPER_SHAPE.choiceMarks + PAPER_SHAPE.written * PAPER_SHAPE.writtenMarks
      );
    }

    await seedPapers(prisma, papers);
    expect(await snapshot()).toEqual(first);
  });
});
