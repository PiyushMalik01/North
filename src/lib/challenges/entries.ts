import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import { canEnter, canSee, canVote, loadViewer, lockedVisible } from './access';
import type { SubmissionInput } from './schemas';

const isUnique = (e: unknown) => (e as { code?: unknown })?.code === 'P2002';

export async function submit(userId: string, slug: string, input: SubmissionInput) {
  return prisma.$transaction(async (tx) => {
    const viewer = await loadViewer(userId, tx);
    const c = await lockedVisible(tx, viewer, slug);
    if (c.postedById === userId) throw forbidden('You posted this challenge'); // the poster judges
    if (!canEnter(viewer, c)) throw forbidden('Only verified members of this college can enter');
    const now = new Date();
    if (c.judgedAt || now < c.opensAt || now >= c.closesAt) throw conflict('This challenge is not open');
    const data = { repoUrl: input.repoUrl ?? null, demoUrl: input.demoUrl ?? null, note: input.note ?? null };
    const reset = { status: 'SUBMITTED' as const, winner: false, reviewedAt: null, reviewedById: null };
    return tx.challengeSubmission.upsert({
      where: { challengeId_userId: { challengeId: c.id, userId } },
      create: { challengeId: c.id, userId, ...data },
      update: { ...data, ...reset },
      select: { id: true, status: true, repoUrl: true, demoUrl: true, note: true },
    });
  });
}

/** The submission's challenge slug, found before taking the challenge lock. */
export async function slugOfSubmission(submissionId: string): Promise<string> {
  const s = await prisma.challengeSubmission.findUnique({
    where: { id: submissionId },
    select: { challenge: { select: { slug: true } } },
  });
  if (!s) throw notFound('Submission not found');
  return s.challenge.slug;
}

/** Vote or unvote: a verified member, not the author, during judging only. */
async function ballot(userId: string, submissionId: string, cast: boolean) {
  const slug = await slugOfSubmission(submissionId);
  await prisma.$transaction(async (tx) => {
    const viewer = await loadViewer(userId, tx);
    const c = await lockedVisible(tx, viewer, slug);
    const s = await tx.challengeSubmission.findUnique({ where: { id: submissionId }, select: { userId: true } });
    if (!s || !canSee(viewer, c)) throw notFound('Submission not found');
    if (c.postedById === userId) throw forbidden('You posted this challenge');
    if (!canVote(viewer, c)) throw forbidden('Only verified members can vote');
    if (s.userId === userId) throw forbidden('You cannot vote on your own submission');
    if (c.judgedAt || new Date() < c.closesAt) throw conflict('Voting is open only during judging');
    if (cast) {
      try {
        await tx.challengeVote.create({ data: { submissionId, userId } });
      } catch (e) {
        throw isUnique(e) ? conflict('You already voted') : e;
      }
    } else {
      const { count } = await tx.challengeVote.deleteMany({ where: { submissionId, userId } });
      if (count === 0) throw notFound('No vote to remove');
    }
  });
}

export const vote = (userId: string, submissionId: string) => ballot(userId, submissionId, true);
export const unvote = (userId: string, submissionId: string) => ballot(userId, submissionId, false);
