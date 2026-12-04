import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile, lockUser } from '@/lib/progress/service';
import { refreshAttributes } from '@/lib/progress/attributes';
import { awardPractice } from '@/lib/play/xp';
import { scorePercent, xpOwed } from '@/lib/assessments/scoring';
import { BOSS_DEFAULTS, isSitting } from '@/lib/assessments/defaults';
import { scheduleEchoes } from '@/lib/assessments/sprint-misses';

type Tx = Prisma.TransactionClient;

/**
 * Score a finished attempt, keep the learner's best, pay XP and complete the
 * node on a first pass. Safe to call twice: a graded attempt is left alone.
 * Call it inside a transaction; it takes the learner's lock itself.
 * A timed sitting (mock, boss, sprint) is scored without a result row or node; a first boss defeat pays XP.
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

  const { type } = attempt.assessment;
  if (isSitting(type)) {
    // Practice: a score, no result row, no node. Only a first boss defeat pays XP.
    const boss = type === 'BOSS';
    const defeated = boss && percent >= BOSS_DEFAULTS.passPercent;
    const earlier = defeated
      ? await tx.assessmentAttempt.count({
          where: { userId, assessmentId: attempt.assessmentId, passed: true, id: { not: attempt.id } },
        })
      : 1;
    const xp = defeated && earlier === 0 ? BOSS_DEFAULTS.xp : 0;
    await tx.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        status: 'GRADED',
        gradedAt: now,
        submittedAt,
        scorePercent: percent,
        xpAwarded: xp,
        ...(boss ? { passed: defeated } : {}),
      },
    });
    if (xp > 0) {
      await ensureProfile(tx, userId);
      await applyActivity(tx, userId, {
        action: 'boss.defeated',
        xp,
        details: { assessmentId: attempt.assessmentId, scorePercent: percent },
      });
    }
    if (type === 'SPRINT') await scheduleEchoes(tx, userId, attempt.id, now);
    // Handed in counts as a play day, like any answered practice item. A lazy close
    // can run days later, so a sitting the clock ran out on does not credit today.
    if (!boss && !opts.timedOut) {
      await awardPractice(tx, userId, {
        action: type === 'SPRINT' ? 'play.sprint' : 'play.mock',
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
