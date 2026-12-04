import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { lockUser } from '@/lib/progress/service';
import { GRACE_MS, pastDeadline } from '@/lib/assessments/scoring';
import { readablePapers } from '@/lib/papers/access';

export type Tx = Prisma.TransactionClient;
export type Saved = Record<string, number | string | null>;

export const TIME_UP = 'Time is up. Your saved answers have been graded.';

const gradingQuestions = { select: { id: true, kind: true, options: true, answerIndex: true, marks: true } };

/**
 * The learner's own attempt with its paper's questions. Writes pass `readable`
 * so a learner who lost access to the paper gets nothing (a 404); the lazy
 * close does not, since closing reveals nothing.
 */
export async function loadOwned(tx: Tx, userId: string, id: string, readable = true) {
  return tx.paperAttempt.findFirst({
    where: { id, userId, ...(readable ? { paper: await readablePapers(userId, tx) } : {}) },
    include: { paper: { select: { id: true, questions: gradingQuestions } } },
  });
}
export type Owned = NonNullable<Awaited<ReturnType<typeof loadOwned>>>;

export const savedOf = (a: { answers: Prisma.JsonValue }): Saved => (a.answers ?? {}) as Saved;

/** Grade the choice questions from what is saved and close the attempt. The caller holds the lock. */
export async function close(tx: Tx, a: Owned, timedOut: boolean): Promise<void> {
  const saved = savedOf(a);
  const choice = a.paper.questions.filter((q) => q.kind === 'CHOICE');
  await tx.paperAttempt.update({
    where: { id: a.id },
    data: {
      status: 'GRADED',
      timedOut,
      submittedAt: timedOut ? a.deadlineAt : new Date(),
      score: choice.filter((q) => saved[q.id] === q.answerIndex).reduce((n, q) => n + q.marks, 0),
      maxScore: choice.reduce((n, q) => n + q.marks, 0),
    },
  });
}

/**
 * The lazy close every read and write runs first: the learner's expired
 * attempts (one, or all on a paper) are closed under their lock, so two
 * requests grade each once.
 */
export async function settle(userId: string, where: { id?: string; paper?: { slug: string } }): Promise<void> {
  const due = {
    ...where,
    userId,
    status: 'IN_PROGRESS' as const,
    deadlineAt: { lt: new Date(Date.now() - GRACE_MS) },
  };
  if (!(await prisma.paperAttempt.count({ where: due }))) return;
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    for (const { id } of await tx.paperAttempt.findMany({ where: due, select: { id: true } })) {
      const a = await loadOwned(tx, userId, id, false);
      if (a?.status === 'IN_PROGRESS' && pastDeadline(a.deadlineAt, new Date())) await close(tx, a, true);
    }
  });
}
