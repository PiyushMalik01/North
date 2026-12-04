import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { GRACE_MS, pastDeadline } from '@/lib/assessments/scoring';
import { readableTrees } from '@/lib/skills/access';
import { readablePapers } from '@/lib/papers/access';

export const questionSelect = {
  id: true,
  position: true,
  kind: true,
  prompt: true,
  options: true,
  marks: true,
  answerIndex: true,
  explanation: true,
  rubric: true,
  skill: { select: { slug: true, name: true } },
} satisfies Prisma.PaperQuestionSelect;

type QuestionRow = Prisma.PaperQuestionGetPayload<{ select: typeof questionSelect }>;

/** A question as the learner sees it. The key, explanation and rubric leave only when `keys` is true. */
export function questionDto(q: QuestionRow, keys: boolean) {
  const { skill, answerIndex, explanation, rubric, ...open } = q;
  return { ...open, topic: skill, ...(keys ? { answerIndex, explanation, rubric } : {}) };
}

export const paperMeta = {
  slug: true,
  title: true,
  source: true,
  year: true,
  term: true,
  sourceUrl: true,
  minutes: true,
} satisfies Prisma.PaperSelect;

/** Papers of one readable subject tree: newest year first, then title. */
export async function listPapers(userId: string, treeSlug: string) {
  const tree = await prisma.skillTree.findFirst({
    where: { AND: [{ slug: treeSlug, kind: 'SUBJECT' }, await readableTrees(userId)] },
    select: { id: true },
  });
  if (!tree) throw notFound('Subject not found');
  const rows = await prisma.paper.findMany({
    where: { AND: [{ treeId: tree.id }, await readablePapers(userId)] },
    select: {
      ...paperMeta,
      questions: { select: { kind: true, marks: true } },
      attempts: {
        where: { userId },
        select: { id: true, status: true, score: true, maxScore: true, deadlineAt: true },
      },
    },
    orderBy: [{ year: { sort: 'desc', nulls: 'last' } }, { title: 'asc' }],
  });
  const now = new Date();
  return rows.map(({ questions, attempts, ...p }) => {
    const marks = (kind: string) =>
      questions.filter((q) => q.kind === kind).reduce((n, q) => n + q.marks, 0);
    const best = attempts
      .filter((a) => a.status === 'GRADED' && a.score !== null)
      .sort((a, b) => b.score! - a.score!)[0];
    return {
      ...p,
      questions: questions.length,
      choiceMarks: marks('CHOICE'),
      writtenMarks: marks('WRITTEN'),
      score: best?.score ?? null,
      maxScore: best?.maxScore ?? null,
      attempts: attempts.length,
      runningAttemptId:
        attempts.find((a) => a.status === 'IN_PROGRESS' && !pastDeadline(a.deadlineAt, now))?.id ?? null,
    };
  });
}

/** One paper with its questions in order. Solutions are refused while a running attempt exists. */
export async function readPaper(userId: string, slug: string, opts: { solutions: boolean }) {
  const paper = await prisma.paper.findFirst({
    where: { AND: [{ slug }, await readablePapers(userId)] },
    select: {
      id: true,
      ...paperMeta,
      questions: { select: questionSelect, orderBy: { position: 'asc' } },
    },
  });
  if (!paper) throw notFound('Paper not found');
  if (opts.solutions) {
    const running = await prisma.paperAttempt.count({
      where: {
        userId,
        paperId: paper.id,
        status: 'IN_PROGRESS',
        deadlineAt: { gte: new Date(Date.now() - GRACE_MS) },
      },
    });
    if (running) throw conflict('Hand in your attempt before you read the solutions.');
  }
  const { id: _id, questions, ...meta } = paper;
  return { ...meta, questions: questions.map((q) => questionDto(q, opts.solutions)) };
}
