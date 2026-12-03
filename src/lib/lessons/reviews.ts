import { z } from 'zod';

import { conflict, notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';

const PAGE = 50;
/** Not-helpful marks (since the last review) that put a published lesson back in the queue. */
const FLAG_AT = 2;

export interface LessonReviewItem {
  id: string;
  nodeTitle: string;
  title: string;
  origin: 'CURATED' | 'NORTH' | 'AI';
  status: 'DRAFT' | 'PUBLISHED';
  body: string;
  explainPrompt: string | null;
  modelAnswer: string | null;
  helpful: number;
  notHelpful: number;
  reasons: string[];
}

/** Same caps as the admin lesson fields. */
export const reviewAction = z.strictObject({
  id: z.string().min(1).max(64),
  action: z.enum(['publish', 'keep', 'reject']),
  title: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).max(20000).optional(),
  explainPrompt: z.string().trim().min(1).max(300).nullable().optional(),
  modelAnswer: z.string().trim().min(1).max(300).nullable().optional(),
});
export type ReviewAction = z.infer<typeof reviewAction>;

const isFlagged = async (id: string, reviewedAt: Date | null) =>
  (await prisma.lessonFeedback.count({
    where: { contentId: id, helpful: false, ...(reviewedAt ? { createdAt: { gt: reviewedAt } } : {}) },
  })) >= FLAG_AT;

/** Drafts, and published lessons learners keep marking unhelpful. Oldest first. */
export async function listReviews(): Promise<LessonReviewItem[]> {
  const flagged = await prisma.$queryRaw<{ id: string }[]>`
    SELECT c.id FROM "LearningContent" c
    WHERE c.status = 'PUBLISHED' AND (
      SELECT count(*) FROM "LessonFeedback" f
      WHERE f."contentId" = c.id AND f.helpful = false
        AND (c."reviewedAt" IS NULL OR f."createdAt" > c."reviewedAt")
    ) >= ${FLAG_AT}
    ORDER BY c."createdAt" ASC
    LIMIT ${PAGE}`;

  const rows = await prisma.learningContent.findMany({
    where: { OR: [{ status: 'DRAFT' }, { id: { in: flagged.map((f) => f.id) } }] },
    orderBy: { createdAt: 'asc' },
    take: PAGE,
    select: {
      id: true,
      title: true,
      origin: true,
      status: true,
      body: true,
      explainPrompt: true,
      modelAnswer: true,
      reviewedAt: true,
      skill: { select: { name: true } },
      feedback: { orderBy: { createdAt: 'desc' }, select: { helpful: true, reason: true, createdAt: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    nodeTitle: r.skill.name,
    title: r.title,
    origin: r.origin,
    status: r.status,
    body: r.body ?? '',
    explainPrompt: r.explainPrompt,
    modelAnswer: r.modelAnswer,
    helpful: r.feedback.filter((f) => f.helpful).length,
    notHelpful: r.feedback.filter((f) => !f.helpful).length,
    reasons: r.feedback.filter((f) => f.reason).slice(0, 5).map((f) => f.reason as string),
  }));
}

/**
 * Act on one queue item. Every write is conditional on the state the item was
 * read in, so two admins on the same item cannot both succeed: the loser gets a 409.
 */
export async function reviewLesson(input: ReviewAction): Promise<void> {
  const { id, action, ...edits } = input;
  const row = await prisma.learningContent.findUnique({
    where: { id },
    select: { status: true, reviewedAt: true, body: true },
  });
  if (!row) throw notFound('Lesson not found');
  const stale = () => conflict('Someone else already handled this lesson.');

  if (action === 'reject') {
    if (row.status !== 'DRAFT') throw conflict('Only a draft can be rejected.');
    const { count } = await prisma.learningContent.deleteMany({ where: { id, status: 'DRAFT' } });
    if (count === 0) throw stale();
    return;
  }

  let guard: { status: 'DRAFT' } | { status: 'PUBLISHED'; reviewedAt: Date | null };
  if (row.status === 'DRAFT') {
    if (action === 'keep') throw conflict('A draft is published or rejected, not kept.');
    guard = { status: 'DRAFT' };
  } else {
    if (!(await isFlagged(id, row.reviewedAt))) throw stale();
    guard = { status: 'PUBLISHED', reviewedAt: row.reviewedAt };
  }

  const now = new Date();
  if (action === 'publish' && !(edits.body ?? row.body)) {
    throw conflict('Add the lesson text before publishing.');
  }
  const data =
    action === 'keep' ? { reviewedAt: now } : { ...edits, status: 'PUBLISHED' as const, reviewedAt: now };
  const { count } = await prisma.learningContent.updateMany({ where: { id, ...guard }, data });
  if (count === 0) throw stale();
}
