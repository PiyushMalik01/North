import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import { slugOfSubmission } from './entries';
import { posterTarget } from './manage';
import type { ReviewInput } from './schemas';

/** The poster (or a platform admin) marks one submission, after the deadline and before judging closes. */
export async function review(userId: string, submissionId: string, input: ReviewInput) {
  const slug = await slugOfSubmission(submissionId);
  return prisma.$transaction(async (tx) => {
    const c = await posterTarget(tx, userId, slug);
    if (new Date() < c.closesAt || c.judgedAt) throw conflict('Submissions can be judged only after the deadline, until judging closes');
    const s = await tx.challengeSubmission.findUnique({ where: { id: submissionId }, select: { userId: true } });
    if (!s) throw notFound('Submission not found');
    if (s.userId === userId) throw forbidden('You cannot judge your own submission');
    return tx.challengeSubmission.update({
      where: { id: submissionId },
      data: {
        status: input.status,
        winner: input.status === 'ACCEPTED' && input.winner === true,
        reviewedById: userId,
        reviewedAt: new Date(),
      },
      select: { id: true, status: true, winner: true, reviewedAt: true },
    });
  });
}

export async function closeJudging(userId: string, slug: string) {
  return prisma.$transaction(async (tx) => {
    const c = await posterTarget(tx, userId, slug);
    if (new Date() < c.closesAt || c.judgedAt) throw conflict('Judging cannot be closed now');
    const pending = await tx.challengeSubmission.count({ where: { challengeId: c.id, status: 'SUBMITTED' } });
    if (pending > 0) throw conflict(`${pending} submission(s) still need a decision`);
    return tx.challenge.update({ where: { id: c.id }, data: { judgedAt: new Date() }, select: { slug: true, judgedAt: true } });
  });
}
