import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { readableTrees } from '@/lib/skills/access';
import { closeExpired, settleIfExpired } from '@/lib/assessments/clock';
import { SPRINT_DEFAULTS } from '@/lib/assessments/defaults';
import { ensureSitting, mockPool, spread } from '@/lib/assessments/mock';
import { readAttempt } from '@/lib/assessments/read';
import { GRACE_MS } from '@/lib/assessments/scoring';
import { missesOf } from '@/lib/assessments/sprint-misses';
import type { AttemptDTO, SprintInfo, SprintMisses } from '@/lib/assessments/types';

type Db = Prisma.TransactionClient | typeof prisma;

export const sprintId = (treeId: string) => `sprint:${treeId}`;

async function subject(db: Db, userId: string, slug: string) {
  const tree = await db.skillTree.findFirst({
    where: { AND: [{ slug, kind: 'SUBJECT' }, await readableTrees(userId, db)] },
    select: { id: true, name: true, slug: true },
  });
  if (!tree) throw notFound('Subject not found');
  return tree;
}

/**
 * The topics the exam is likeliest to ask: the nodes with the most questions in the
 * published papers the learner may read, ties by node order. A subject with no paper
 * questions (or fewer than three topics in them) is filled from its first topics.
 */
async function sprintTopics(db: Db, userId: string, treeId: string) {
  const member = (
    await db.user.findUnique({
      where: { id: userId },
      select: { collegeMembership: { select: { collegeId: true, status: true } } },
    })
  )?.collegeMembership;
  const nodes = await db.skillNode.findMany({
    where: { treeId, retiredAt: null },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { id: true, slug: true, name: true },
  });
  const counts = await db.paperQuestion.groupBy({
    by: ['skillId'],
    where: {
      skillId: { in: nodes.map((n) => n.id) },
      paper: {
        treeId,
        published: true,
        OR: [
          { collegeId: null },
          ...(member?.status === 'ACTIVE' ? [{ collegeId: member.collegeId }] : []),
        ],
      },
    },
    _count: { _all: true },
  });
  const seen = new Map(counts.map((c) => [c.skillId, c._count._all]));
  const ranked = nodes
    .map((n, order) => ({ ...n, skillId: n.id, count: seen.get(n.id) ?? 0, order }))
    // Array sort is stable, but the order is explicit so a tie never depends on it.
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, SPRINT_DEFAULTS.topics);
  return ranked.map(({ skillId, slug, name, count }) => ({ skillId, slug, name, count }));
}

const practiceOf = (db: Db, skillIds: string[]) =>
  db.question.findMany({
    where: { ...mockPool, skillId: { in: skillIds } },
    select: { id: true, skillId: true },
  });

export async function readSprint(userId: string, treeSlug: string): Promise<SprintInfo> {
  const tree = await subject(prisma, userId, treeSlug);
  const assessmentId = sprintId(tree.id);
  const stale = await prisma.assessmentAttempt.findMany({
    where: { userId, assessmentId, status: 'IN_PROGRESS', deadlineAt: { lt: new Date(Date.now() - GRACE_MS) } },
    select: { id: true },
  });
  for (const a of stale) await settleIfExpired(userId, a.id);

  const topics = await sprintTopics(prisma, userId, tree.id);
  const [available, running, last] = await Promise.all([
    practiceOf(prisma, topics.map((t) => t.skillId)),
    prisma.assessmentAttempt.findFirst({
      where: { userId, assessmentId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
    }),
    prisma.assessmentAttempt.findFirst({
      where: { userId, assessmentId, status: 'GRADED' },
      orderBy: { startedAt: 'desc' },
      select: { id: true, gradedAt: true, submittedAt: true, sections: { select: { score: true, maxScore: true } } },
    }),
  ]);
  const ready = available.length >= SPRINT_DEFAULTS.minQuestions;
  return {
    tree: tree.slug,
    topics,
    minutes: SPRINT_DEFAULTS.minutes,
    questions: Math.min(available.length, SPRINT_DEFAULTS.questions),
    canStart: ready,
    reason: ready ? null : 'This subject needs more practice questions first.',
    attemptId: running?.id ?? null,
    last: last
      ? {
          attemptId: last.id,
          score: last.sections.reduce((n, s) => n + (s.score ?? 0), 0),
          maxScore: last.sections.reduce((n, s) => n + s.maxScore, 0),
          at: (last.gradedAt ?? last.submittedAt ?? new Date()).toISOString(),
        }
      : null,
  };
}

/** Start the sprint of a subject, or hand back the one still on the clock. */
export async function startSprint(userId: string, treeSlug: string): Promise<AttemptDTO> {
  const attemptId = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const tree = await subject(tx, userId, treeSlug);
    const id = sprintId(tree.id);
    const running = await tx.assessmentAttempt.findFirst({
      where: { userId, assessmentId: id, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
    });
    if (running && !(await closeExpired(tx, running.id))) return running.id;

    const topics = await sprintTopics(tx, userId, tree.id);
    const rows = await practiceOf(tx, topics.map((t) => t.skillId));
    const grouped = new Map<string, string[]>();
    for (const r of rows) grouped.set(r.skillId, [...(grouped.get(r.skillId) ?? []), r.id]);
    const dealt = spread([...grouped.values()], SPRINT_DEFAULTS.questions);
    if (dealt.length < SPRINT_DEFAULTS.minQuestions) {
      throw conflict('This sprint is not ready yet: the subject needs more practice questions.');
    }
    const assessment = await ensureSitting(
      tx,
      {
        id,
        type: 'SPRINT',
        title: `Kal exam hai: ${tree.name}`,
        description: `A 25 minute sprint over the likeliest topics of ${tree.name}. It pays no XP.`,
        difficulty: 'INTERMEDIATE',
        minutes: SPRINT_DEFAULTS.minutes,
      },
      { treeId: tree.id },
      [{ kind: 'QUIZ', sortOrder: 0, weight: 100, questionCount: SPRINT_DEFAULTS.questions }]
    );
    const now = Date.now();
    const created = await tx.assessmentAttempt.create({
      data: {
        userId,
        assessmentId: assessment.id,
        startedAt: new Date(now),
        deadlineAt: new Date(now + (assessment.timeLimit ?? SPRINT_DEFAULTS.minutes) * 60_000),
        sections: { create: [{ kind: 'QUIZ', questionIds: dealt, maxScore: dealt.length }] },
      },
      select: { id: true },
    });
    return created.id;
  });
  return readAttempt(userId, attemptId);
}

/** The "jo galat hua" sheet of a graded sprint: wrong and blank answers by topic, most misses first. */
export async function readMisses(userId: string, attemptId: string): Promise<SprintMisses> {
  await settleIfExpired(userId, attemptId);
  const attempt = await prisma.assessmentAttempt.findFirst({
    where: {
      id: attemptId,
      userId,
      assessment: { type: 'SPRINT', tree: await readableTrees(userId) },
    },
    select: { status: true, sections: { select: { score: true, maxScore: true } } },
  });
  if (!attempt) throw notFound('Attempt not found');
  if (attempt.status !== 'GRADED') throw conflict('The sheet opens once the sprint is graded.');

  const misses = await missesOf(prisma, attemptId);
  const nodes = await prisma.skillNode.findMany({
    where: { id: { in: misses.map((m) => m.skillId) } },
    select: { id: true, slug: true, name: true },
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const topics = [...new Set(misses.map((m) => m.skillId))].map((skillId) => {
    const questions = misses
      .filter((m) => m.skillId === skillId)
      .map((m) => ({
        prompt: m.prompt,
        options: m.options,
        answerIndex: m.answerIndex,
        chosen: m.chosen,
        explanation: m.explanation,
      }));
    const node = byId.get(skillId);
    return { skillId, slug: node?.slug ?? '', name: node?.name ?? '', missed: questions.length, questions };
  });
  return {
    score: attempt.sections.reduce((n, s) => n + (s.score ?? 0), 0),
    maxScore: attempt.sections.reduce((n, s) => n + s.maxScore, 0),
    topics: topics.sort((a, b) => b.missed - a.missed),
  };
}
