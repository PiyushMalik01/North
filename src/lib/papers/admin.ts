import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { paperMeta, questionSelect } from '@/lib/papers/read';
import type { PaperCreateInput, PaperUpdateInput } from '@/lib/papers/schemas';

/**
 * Paper management. The routes check who may call; `collegeId` scopes every
 * call to one college's papers (undefined for the platform admin: all papers).
 */
const scope = (collegeId?: string): Prisma.PaperWhereInput => (collegeId === undefined ? {} : { collegeId });

const adminSelect = {
  id: true,
  ...paperMeta,
  published: true,
  collegeId: true,
  tree: { select: { slug: true } },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PaperSelect;

export async function listAdminPapers(collegeId?: string) {
  const rows = await prisma.paper.findMany({
    where: scope(collegeId),
    select: { ...adminSelect, _count: { select: { questions: true, attempts: true } } },
    orderBy: [{ createdAt: 'desc' }],
  });
  return rows.map(({ _count, ...p }) => ({ ...p, questions: _count.questions, attempts: _count.attempts }));
}

export async function readAdminPaper(id: string, collegeId?: string) {
  const paper = await prisma.paper.findFirst({
    where: { id, ...scope(collegeId) },
    select: {
      ...adminSelect,
      questions: { select: { ...questionSelect, skillId: true }, orderBy: { position: 'asc' } },
      _count: { select: { attempts: true } },
    },
  });
  if (!paper) throw notFound('Paper not found');
  const { _count, ...rest } = paper;
  return { ...rest, attempts: _count.attempts };
}

/** Always created unpublished: it is published by an update, once it has questions. */
export const MAX_COLLEGE_PAPERS = 200;

export async function createPaper(input: PaperCreateInput, createdById: string, collegeId?: string) {
  const { treeSlug, ...fields } = input;
  // A college files its own exam papers, on a published subject of the platform or of its own.
  const tree = await prisma.skillTree.findFirst({
    where: {
      slug: treeSlug,
      kind: 'SUBJECT',
      ...(collegeId !== undefined && {
        published: true,
        OR: [{ ownerType: 'PLATFORM' }, { ownerType: 'COLLEGE', collegeId }],
      }),
    },
    select: { id: true },
  });
  if (!tree) throw collegeId === undefined ? badRequest('Subject not found') : notFound('Subject not found');
  const made = await prisma.$transaction(async (tx) => {
    if (collegeId !== undefined) {
      // Count inside the lock, so two requests at once cannot both pass the cap.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`college-papers:${collegeId}`}))`;
      if ((await tx.paper.count({ where: { collegeId } })) >= MAX_COLLEGE_PAPERS)
        throw conflict(`A college can keep at most ${MAX_COLLEGE_PAPERS} papers.`);
    }
    if (await tx.paper.count({ where: { slug: input.slug } })) throw conflict('That slug is taken');
    return tx.paper.create({
      data: {
        ...fields,
        ...(collegeId !== undefined && { source: 'COLLEGE_EXAM' as const }),
        treeId: tree.id,
        collegeId: collegeId ?? null,
        createdById,
        published: false,
      },
      select: { id: true },
    });
  });
  return readAdminPaper(made.id, collegeId);
}

/**
 * Replace the fields and the whole ordered question list: a question with an
 * `id` is updated, one without is created, one missing is deleted. Positions
 * follow the array order.
 */
export async function updatePaper(id: string, input: PaperUpdateInput, collegeId?: string) {
  const { questions, ...fields } = input;
  await prisma.$transaction(async (tx) => {
    const paper = await tx.paper.findFirst({
      where: { id, ...scope(collegeId) },
      select: { treeId: true, questions: { select: { id: true } } },
    });
    if (!paper) throw notFound('Paper not found');
    const own = new Set(paper.questions.map((q) => q.id));
    const sent = questions.flatMap((q) => (q.id ? [q.id] : []));
    if (sent.some((q) => !own.has(q)) || new Set(sent).size !== sent.length)
      throw badRequest('A question id is not on this paper');
    const skillIds = [...new Set(questions.flatMap((q) => (q.skillId ? [q.skillId] : [])))];
    if (skillIds.length && (await tx.skillNode.count({ where: { id: { in: skillIds }, treeId: paper.treeId } })) !== skillIds.length)
      throw badRequest('A topic is not part of this paper\'s subject');

    await tx.paperQuestion.deleteMany({ where: { paperId: id, id: { notIn: sent } } });
    // Park the kept ones on negative positions so a reorder never meets the unique (paperId, position).
    for (const [i, qid] of sent.entries())
      await tx.paperQuestion.update({ where: { id: qid }, data: { position: -(i + 1) } });
    for (const [position, q] of questions.entries()) {
      const data = {
        position,
        skillId: q.skillId ?? null,
        kind: q.kind,
        prompt: q.prompt,
        marks: q.marks,
        options: q.kind === 'CHOICE' ? q.options : [],
        answerIndex: q.kind === 'CHOICE' ? q.answerIndex : null,
        explanation: q.explanation ?? null,
        rubric: q.kind === 'WRITTEN' ? q.rubric : [],
      };
      if (q.id) await tx.paperQuestion.update({ where: { id: q.id }, data });
      else await tx.paperQuestion.create({ data: { ...data, paperId: id } });
    }
    await tx.paper.update({
      where: { id },
      data: { ...fields, ...(collegeId !== undefined && { source: 'COLLEGE_EXAM' as const }) },
    });
  });
  return readAdminPaper(id, collegeId);
}

export async function deletePaper(id: string, collegeId?: string): Promise<void> {
  const { count } = await prisma.paper.deleteMany({ where: { id, ...scope(collegeId) } });
  if (!count) throw notFound('Paper not found');
}
