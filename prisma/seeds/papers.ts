import type { PrismaClient } from '@prisma/client';
import type { SeedPaper } from './data/papers/types';
import { log } from './context';

/**
 * North practice papers (source NORTH_PRACTICE), written from `prisma/seeds/data/papers`.
 *
 * Idempotent. A paper is upserted by slug and its questions by position. A new
 * paper is created unpublished and published at the end of its own seeding; an
 * existing paper keeps its `published` flag (admins own it). Questions beyond
 * the new length are removed only when the paper has no attempts.
 */
async function seedPaper(prisma: PrismaClient, paper: SeedPaper): Promise<void> {
  const tree = await prisma.skillTree.findFirst({
    where: { slug: paper.subject, kind: 'SUBJECT' },
    select: { id: true },
  });
  if (!tree) throw new Error(`${paper.slug}: unknown subject "${paper.subject}"`);
  const nodes = new Map(
    (await prisma.skillNode.findMany({ where: { treeId: tree.id }, select: { id: true, slug: true } })).map((n) => [
      n.slug,
      n.id,
    ])
  );
  const existing = await prisma.paper.findUnique({ where: { slug: paper.slug }, select: { id: true } });
  const fields = { title: paper.title, minutes: paper.minutes, source: 'NORTH_PRACTICE' as const, treeId: tree.id };
  const row = await prisma.paper.upsert({
    where: { slug: paper.slug },
    update: fields,
    create: { ...fields, slug: paper.slug, published: false },
    select: { id: true },
  });

  for (const [position, q] of paper.questions.entries()) {
    const skillId = nodes.get(q.topic);
    if (!skillId) throw new Error(`${paper.slug} question ${position + 1}: unknown topic "${q.topic}"`);
    const data =
      q.kind === 'CHOICE'
        ? { options: q.options, answerIndex: q.answer, explanation: q.explanation, rubric: [] }
        : { options: [], answerIndex: null, explanation: q.modelAnswer, rubric: q.rubric };
    const fieldsQ = { skillId, kind: q.kind, prompt: q.prompt, marks: q.marks, ...data };
    await prisma.paperQuestion.upsert({
      where: { paperId_position: { paperId: row.id, position } },
      update: fieldsQ,
      create: { ...fieldsQ, paperId: row.id, position },
    });
  }
  if (!(await prisma.paperAttempt.count({ where: { paperId: row.id } }))) {
    await prisma.paperQuestion.deleteMany({ where: { paperId: row.id, position: { gte: paper.questions.length } } });
  }
  if (!existing) await prisma.paper.update({ where: { id: row.id }, data: { published: true } });
}

export async function seedPapers(prisma: PrismaClient, papers: SeedPaper[]): Promise<void> {
  for (const paper of papers) await seedPaper(prisma, paper);
  log(`✓ papers: ${papers.length}`);
}
