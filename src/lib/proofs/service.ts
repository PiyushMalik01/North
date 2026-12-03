import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile } from '@/lib/progress/service';
import { BONUS_XP, normalizeProofUrl } from './rules';
import type { DecisionInput, SubmitInput } from './schemas';
import type { ReviewItemDTO, SubmissionDTO } from './types';

/**
 * Bonus XP for work done outside North (a shipped project, a merged pull
 * request, GSSoC, a hackathon win), backed by proof a reviewer checks.
 *
 * - Approval is a conditional update on a PENDING row, so a submission is
 *   decided once even if two reviewers click at the same time.
 * - The XP is fixed per category; the reviewer only approves or rejects.
 * - Every grant goes through applyActivity, so ActivityLog is the audit trail
 *   and carries the submission id as its proof.
 */

const submissionSelect = {
  id: true,
  category: true,
  title: true,
  url: true,
  description: true,
  status: true,
  reviewNote: true,
  reviewedAt: true,
  xpAwarded: true,
  createdAt: true,
} as const;

type SubmissionRow = Prisma.SubmissionGetPayload<{ select: typeof submissionSelect }>;

function toSubmissionDTO(s: SubmissionRow): SubmissionDTO {
  return {
    ...s,
    reviewedAt: s.reviewedAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
  };
}

export async function submitProof(userId: string, input: SubmitInput): Promise<SubmissionDTO> {
  try {
    const row = await prisma.submission.create({
      data: {
        userId,
        category: input.category,
        title: input.title,
        url: input.url,
        urlKey: normalizeProofUrl(input.url),
        description: input.description,
      },
      select: submissionSelect,
    });
    return toSubmissionDTO(row);
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      throw conflict('That link has already been submitted. Each piece of work counts once.');
    }
    throw e;
  }
}

export async function listMySubmissions(userId: string): Promise<SubmissionDTO[]> {
  const rows = await prisma.submission.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: submissionSelect,
  });
  return rows.map(toSubmissionDTO);
}

/* ── review ────────────────────────────────────────────────────────────────── */

export async function listReviewQueue(
  reviewerId: string,
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
): Promise<ReviewItemDTO[]> {
  const rows = await prisma.submission.findMany({
    where: { status },
    orderBy: { createdAt: status === 'PENDING' ? 'asc' : 'desc' },
    take: 200,
    select: {
      ...submissionSelect,
      userId: true,
      user: { select: { name: true, email: true, college: true, year: true } },
      reviewer: { select: { name: true } },
    },
  });
  return rows.map((r) => ({
    ...toSubmissionDTO(r),
    student: { name: r.user.name, email: r.user.email, college: r.user.college, year: r.user.year },
    xp: r.status === 'APPROVED' ? r.xpAwarded : BONUS_XP[r.category],
    reviewerName: r.reviewer?.name ?? null,
    isOwn: r.userId === reviewerId,
  }));
}

export async function decide(reviewerId: string, submissionId: string, input: DecisionInput) {
  await prisma.$transaction(async (tx) => {
    const sub = await tx.submission.findUnique({
      where: { id: submissionId },
      select: { id: true, userId: true, category: true, url: true },
    });
    if (!sub) throw notFound('Submission not found');
    if (sub.userId === reviewerId) throw forbidden('You cannot review your own submission');

    const approve = input.decision === 'approve';
    const xp = approve ? BONUS_XP[sub.category] : 0;

    // Conditional on PENDING: two reviewers clicking at once decide it once.
    const { count } = await tx.submission.updateMany({
      where: { id: sub.id, status: 'PENDING' },
      data: {
        status: approve ? 'APPROVED' : 'REJECTED',
        reviewerId,
        reviewNote: input.note?.trim() || null,
        reviewedAt: new Date(),
        xpAwarded: xp,
      },
    });
    if (count === 0) throw conflict('Someone has already reviewed this submission');
    if (!approve) return;

    await ensureProfile(tx, sub.userId);
    await applyActivity(tx, sub.userId, {
      action: 'submission.approved',
      xp,
      details: { submissionId: sub.id, category: sub.category, url: sub.url, reviewerId },
    });
  });
}
