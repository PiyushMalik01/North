import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import type { Decision } from '@/lib/papers/draft-schemas';
import { DRAFT_DECIDED, TOPIC_RETIRED } from '@/lib/papers/draft-messages';

const PAGE = 50;

const encode = (d: { createdAt: Date; id: string }) =>
  Buffer.from(`${d.createdAt.toISOString()}|${d.id}`).toString('base64url');

function decode(cursor: string) {
  const [iso, id] = Buffer.from(cursor, 'base64url').toString().split('|');
  const at = new Date(iso);
  if (!id || Number.isNaN(at.getTime())) throw badRequest('Invalid cursor');
  return { at, id };
}

/** The review queue, oldest first. Paper and source are plain columns, so they are looked up and may be gone. */
export async function listDrafts(q: { status: 'PENDING' | 'APPROVED' | 'REJECTED'; paperId?: string; cursor?: string }) {
  const after = q.cursor ? decode(q.cursor) : null;
  const rows = await prisma.questionDraft.findMany({
    where: {
      status: q.status,
      ...(q.paperId ? { paperId: q.paperId } : {}),
      // Keyset paging: still right when the row the cursor came from has left the filter.
      ...(after ? { OR: [{ createdAt: { gt: after.at } }, { createdAt: after.at, id: { gt: after.id } }] } : {}),
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: PAGE + 1,
    include: { skill: { select: { slug: true, name: true, tree: { select: { slug: true } } } } },
  });
  const page = rows.slice(0, PAGE);
  const ids = <T>(pick: (r: (typeof page)[number]) => T | null) => [...new Set(page.map(pick).filter((v): v is T => !!v))];
  const [papers, sources] = await Promise.all([
    prisma.paper.findMany({ where: { id: { in: ids((r) => r.paperId) } }, select: { id: true, title: true } }),
    prisma.paperQuestion.findMany({ where: { id: { in: ids((r) => r.sourceId) } }, select: { id: true, prompt: true } }),
  ]);
  const items = page.map(({ skill, ...d }) => ({
    ...d,
    topic: { slug: skill.slug, name: skill.name },
    treeSlug: skill.tree.slug,
    paper: papers.find((p) => p.id === d.paperId) ?? null,
    sourcePrompt: sources.find((s) => s.id === d.sourceId)?.prompt ?? null,
  }));
  return { items, nextCursor: rows.length > PAGE ? encode(page[PAGE - 1]) : null };
}

/** Approve makes one practice Question; reject makes none. Only a PENDING draft can be decided. */
export async function decideDraft(adminId: string, draftId: string, decision: Decision) {
  const reviewed = { reviewedById: adminId, reviewedAt: new Date() };
  return prisma.$transaction(async (tx) => {
    // The status check is the claim: a second decision waits on the row lock, then matches nothing.
    const edit = decision.action === 'approve' ? decision.edit : undefined;
    const claimed = await tx.questionDraft.updateMany({
      where: { id: draftId, status: 'PENDING' },
      data: { status: decision.action === 'approve' ? 'APPROVED' : 'REJECTED', ...reviewed, ...edit },
    });
    if (claimed.count === 0) {
      if (!(await tx.questionDraft.count({ where: { id: draftId } }))) throw notFound('Draft not found');
      throw conflict(DRAFT_DECIDED);
    }
    const draft = await tx.questionDraft.findUniqueOrThrow({ where: { id: draftId } });
    if (decision.action === 'reject') return { id: draft.id, status: draft.status, questionId: null };
    const node = await tx.skillNode.findUnique({ where: { id: draft.skillId }, select: { retiredAt: true } });
    if (!node || node.retiredAt) throw conflict(TOPIC_RETIRED); // rolls the claim back
    const question = await tx.question.create({
      data: {
        key: `draft:${draft.id}`,
        kind: 'QUIZ',
        practice: true,
        skillId: draft.skillId,
        prompt: draft.prompt,
        options: draft.options,
        answerIndex: draft.answerIndex,
        explanation: draft.explanation,
      },
      select: { id: true },
    });
    await tx.questionDraft.update({ where: { id: draft.id }, data: { questionId: question.id } });
    return { id: draft.id, status: draft.status, questionId: question.id };
  });
}
