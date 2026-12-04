import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { lockUser } from '@/lib/progress/service';
import { gradeAttempt } from '@/lib/assessments/grading';
import { readableTrees } from '@/lib/skills/access';
import { GRACE_MS, countCorrect, pastDeadline } from '@/lib/assessments/scoring';

type Tx = Prisma.TransactionClient;

export const TIME_UP = 'Time is up. Your saved answers have been graded.';

/**
 * Close a timed attempt whose clock ran out: every section still open is
 * graded from its saved answers (code that was never submitted scores 0), and
 * the attempt is graded. Returns false and changes nothing when the attempt is
 * not timed, not expired at `at`, or already finished, so it is safe to repeat.
 * The caller holds the learner's lock.
 */
export async function closeExpired(tx: Tx, attemptId: string, at = new Date()): Promise<boolean> {
  const attempt = await tx.assessmentAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: { sections: true },
  });
  if (attempt.status !== 'IN_PROGRESS' || !pastDeadline(attempt.deadlineAt, at)) return false;

  const open = attempt.sections.filter((s) => !s.submittedAt);
  const keys = new Map(
    (
      await tx.question.findMany({
        where: { id: { in: open.flatMap((s) => (s.kind === 'CODING' ? [] : s.questionIds)) } },
        select: { id: true, answerIndex: true },
      })
    ).map((q) => [q.id, q.answerIndex])
  );
  for (const s of open) {
    const saved = Array.isArray(s.answers) ? (s.answers as (number | null)[]) : [];
    await tx.attemptSection.update({
      where: { id: s.id },
      data: {
        submittedAt: attempt.deadlineAt,
        score:
          s.kind === 'CODING'
            ? 0
            : countCorrect(
                saved,
                s.questionIds.map((id) => keys.get(id) ?? null)
              ),
        feedback: 'Time ran out: what you had saved was graded.',
      },
    });
  }
  await tx.assessmentAttempt.update({
    where: { id: attemptId },
    data: { submittedAt: attempt.deadlineAt },
  });
  await gradeAttempt(tx, attemptId, { timedOut: true });
  return true;
}

/**
 * The lazy close every read and write of an attempt runs first. One cheap read
 * when nothing is due; otherwise the close runs under the learner's lock, so two
 * requests at once grade it once. An attempt the learner may not read is left alone.
 */
export async function settleIfExpired(userId: string, attemptId: string): Promise<void> {
  const due = {
    id: attemptId,
    userId,
    status: 'IN_PROGRESS' as const,
    deadlineAt: { lt: new Date(Date.now() - GRACE_MS) },
  };
  if (!(await prisma.assessmentAttempt.count({ where: due }))) return;
  const tree = await readableTrees(userId);
  const readable = { ...due, assessment: { OR: [{ skill: { tree } }, { tree }, { branch: { tree } }] } };
  if (!(await prisma.assessmentAttempt.count({ where: readable }))) return;
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await closeExpired(tx, attemptId);
  });
}
