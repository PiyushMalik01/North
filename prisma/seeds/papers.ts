import type { Prisma, PrismaClient } from '@prisma/client';
import type { SeedPaper } from './data/papers/types';
import { log } from './context';

/**
 * North practice papers (source NORTH_PRACTICE), written from `prisma/seeds/data/papers`.
 *
 * Idempotent. A paper is upserted by slug and its questions by position. A new
 * paper is created unpublished and published at the end of its own seeding; an
 * existing paper keeps its `published` flag (admins own it). Questions beyond
 * the new length are removed only when the paper has no attempts.
 * A seeded paper is owned by its data file: a re-seed overwrites its text and
 * keys, so corrections go in the data file, not in the admin screen.
 * Each paper is checked before its first write and written in one transaction.
 */
async function seedPaper(client: PrismaClient, paper: SeedPaper): Promise<void> {
  const tree = await client.skillTree.findFirst({
    where: { slug: paper.subject, kind: 'SUBJECT' },
    select: { id: true },
  });
  if (!tree) throw new Error(`${paper.slug}: unknown subject "${paper.subject}"`);
  const nodes = new Map(
    (await client.skillNode.findMany({ where: { treeId: tree.id }, select: { id: true, slug: true } })).map((n) => [
      n.slug,
      n.id,
    ])
  );
  if (!paper.questions.length) throw new Error(`${paper.slug}: no questions`);
  for (const [i, q] of paper.questions.entries())
    if (!nodes.has(q.topic)) throw new Error(`${paper.slug} question ${i + 1}: unknown topic "${q.topic}"`);
  await client.$transaction((prisma) => writePaper(prisma, paper, tree.id, nodes), { timeout: 60_000 });
}

async function writePaper(
  prisma: Prisma.TransactionClient,
  paper: SeedPaper,
  treeId: string,
  nodes: Map<string, string>
): Promise<void> {
  const existing = await prisma.paper.findUnique({ where: { slug: paper.slug }, select: { id: true } });
  const fields = { title: paper.title, minutes: paper.minutes, source: 'NORTH_PRACTICE' as const, treeId };
  const row = await prisma.paper.upsert({
    where: { slug: paper.slug },
    update: fields,
    create: { ...fields, slug: paper.slug, published: false },
    select: { id: true },
  });

  for (const [position, q] of paper.questions.entries()) {
    const skillId = nodes.get(q.topic) as string;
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
