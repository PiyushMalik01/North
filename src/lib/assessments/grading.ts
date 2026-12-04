import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile, lockUser } from '@/lib/progress/service';
import { refreshAttributes } from '@/lib/progress/attributes';
import { awardPractice } from '@/lib/play/xp';
import { scorePercent, xpOwed } from '@/lib/assessments/scoring';

type Tx = Prisma.TransactionClient;

/**
 * Score a finished attempt, keep the learner's best, pay XP and complete the
 * node on a first pass. Safe to call twice: a graded attempt is left alone.
 * Call it inside a transaction; it takes the learner's lock itself.
 * A mock is scored and nothing else: see `gradeMock`.
 */
export async function gradeAttempt(
  tx: Tx,
  attemptId: string,
  opts: { timedOut?: boolean } = {}
): Promise<void> {
  const { userId } = await tx.assessmentAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    select: { userId: true },
  });
  await lockUser(tx, userId);

  const attempt = await tx.assessmentAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      sections: true,
      assessment: {
        select: {
          type: true,
          sections: { select: { kind: true, weight: true } },
          skill: { select: { id: true, slug: true, xp: true, passPercent: true } },
        },
      },
    },
  });
  if (attempt.status === 'GRADED') return;

  const weights = new Map(attempt.assessment.sections.map((s) => [s.kind, s.weight]));
  const percent = scorePercent(
    attempt.sections.map((s) => ({
      weight: weights.get(s.kind) ?? 0,
      score: s.score,
      maxScore: s.maxScore,
    }))
  );
  const now = new Date();
  const submittedAt = attempt.submittedAt ?? now;

  if (attempt.assessment.type === 'MOCK') {
    // Practice: a score, no pass, no XP, no result row, no node.
    await tx.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { status: 'GRADED', gradedAt: now, submittedAt, scorePercent: percent, xpAwarded: 0 },
    });
    // Handed in counts as a play day, like any answered practice item. A lazy close
    // can run days later, so a mock the clock ran out on does not credit today.
    if (!opts.timedOut) {
      await awardPractice(tx, userId, {
        action: 'play.mock',
        xp: 0,
        details: { assessmentId: attempt.assessmentId, scorePercent: percent },
      });
    }
    return;
  }

  const { skill } = attempt.assessment;
  // Grading proves a node; a tree-wide test has none and is never graded here.
  if (!skill) throw conflict('This test does not prove a skill.');
  const passed = percent >= skill.passPercent;

  let xp = 0;
  if (passed) {
    const others = await tx.assessmentAttempt.findMany({
      where: { userId, assessmentId: attempt.assessmentId, id: { not: attempt.id } },
      select: { xpAwarded: true, scorePercent: true, passed: true },
    });
    const best = Math.max(
      percent,
      ...others.flatMap((o) => (o.passed && o.scorePercent !== null ? [o.scorePercent] : []))
    );
    xp = xpOwed(
      skill.xp,
      best,
      others.reduce((sum, o) => sum + o.xpAwarded, 0)
    );
  }

  await tx.assessmentAttempt.update({
    where: { id: attempt.id },
    data: {
      status: 'GRADED',
      gradedAt: now,
      submittedAt,
      scorePercent: percent,
      passed,
      xpAwarded: xp,
    },
  });

  const resultKey = { userId_assessmentId: { userId, assessmentId: attempt.assessmentId } };
  const previous = await tx.assessmentResult.findUnique({ where: resultKey });
  if (!previous || percent > previous.score) {
    const result = {
      score: percent,
      maxScore: 100,
      // A pass stays a pass, even if the pass mark was raised since.
      passed: passed || (previous?.passed ?? false),
      completedAt: now,
      timeSpent: Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000),
    };
    await tx.assessmentResult.upsert({
      where: resultKey,
      update: result,
      create: { userId, assessmentId: attempt.assessmentId, ...result },
    });
  }

  await ensureProfile(tx, userId);
  await applyActivity(tx, userId, {
    action: passed ? 'assessment.passed' : 'assessment.attempted',
    xp,
    details: { skill: skill.slug, scorePercent: percent },
  });

  if (passed) await completeNode(tx, userId, skill.id, now);
}

/** Mark the node done the first time it is passed; a later pass changes nothing. */
async function completeNode(tx: Tx, userId: string, skillId: string, now: Date): Promise<void> {
  const where = { userId_skillId: { userId, skillId } };
  const existing = await tx.userSkillProgress.findUnique({ where });
  if (existing?.completedAt) return;
  const done = {
    status: 'COMPLETED' as const,
    progressPercent: 100,
    completedAt: now,
    lastPracticedAt: now,
  };
  await tx.userSkillProgress.upsert({
    where,
    update: { ...done, startedAt: existing?.startedAt ?? now },
    create: { userId, skillId, ...done, startedAt: now },
  });
}

/**
 * A mark for one section that was waiting on a human, or on the AI first pass (null reviewer). Grades the
 * attempt when it was the last one outstanding. Who may call this is the
 * caller's decision.
 */
export async function reviewSection(
  reviewerId: string | null,
  attemptSectionId: string,
  review: { scorePercent: number; feedback: string; confidence?: number }
): Promise<void> {
  const graded = await prisma.$transaction(async (tx) => {
    const found = await tx.attemptSection.findUnique({
      where: { id: attemptSectionId },
      select: { attempt: { select: { userId: true } } },
    });
    if (!found) throw notFound('Section not found');
    await lockUser(tx, found.attempt.userId);

    const section = await tx.attemptSection.findUniqueOrThrow({ where: { id: attemptSectionId } });
    if (!section.needsReview) throw conflict('This section is not waiting for review.');

    await tx.attemptSection.update({
      where: { id: section.id },
      data: {
        score: Math.round((review.scorePercent * section.maxScore) / 100),
        feedback: review.feedback,
        needsReview: false,
        reviewedById: reviewerId,
        confidence: review.confidence,
        reviewedAt: new Date(),
      },
    });
    const waiting = await tx.attemptSection.count({
      where: { attemptId: section.attemptId, needsReview: true },
    });
    // An attempt still IN_PROGRESS has sections left to sit: grading waits for the last submit.
    const { status } = await tx.assessmentAttempt.findUniqueOrThrow({
      where: { id: section.attemptId },
      select: { status: true },
    });
    if (waiting === 0 && status === 'PENDING_REVIEW') {
      await gradeAttempt(tx, section.attemptId);
      return found.attempt.userId;
    }
    return null;
  });
  // After the commit. Never throws.
  if (graded) await refreshAttributes(graded, new Date(), { force: true });
}
