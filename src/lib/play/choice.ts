import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import type { CardDef, Learner } from '@/lib/play/cards';
import { PUBLIC_TREE, readableTrees, readableTreesOf } from '@/lib/skills/access';
import { dimAfter, echoAfter, firstEchoes, isRelightDay, lapses, seeded } from '@/lib/play/rules';
import type { ChoiceReveal, EchoResponse, QuizResponse } from '@/lib/play/types';

/** QUIZ and ECHO: one multiple-choice question from the bank. */

const WINDOW_MS = 30_000;

/**
 * A live multiple-choice question on a live node of a published platform tree.
 * A college's own tree is readable by its members only, and this filter knows no reader, so play leaves those out.
 */
export const choiceWhere = {
  kind: { in: ['QUIZ', 'RAPID_FIRE'] },
  retiredAt: null,
  answerIndex: { not: null },
  skill: { retiredAt: null, tree: PUBLIC_TREE },
} satisfies Prisma.QuestionWhereInput;

interface ChoiceKey {
  index: number;
  explanation: string | null;
}

const choice = z.number().int().min(0).max(19).nullable();
const quizResponse: z.ZodType<QuizResponse> = z.object({ choice });
const echoResponse: z.ZodType<EchoResponse> = z.object({
  choice,
  confidence: z.enum(['sure', 'think', 'guess']),
});

/** Options shuffled by each variant, so the key is stable for the prompt. */
async function build(items: { ref: string; variant: number }[]) {
  const rows = await prisma.question.findMany({
    where: { id: { in: items.map((i) => i.ref) }, ...choiceWhere },
    select: {
      id: true,
      prompt: true,
      options: true,
      answerIndex: true,
      explanation: true,
      skill: { select: { name: true } },
    },
  });
  const byId = new Map(rows.map((q) => [q.id, q]));
  return items.map(({ ref, variant }) => {
    const q = byId.get(ref);
    if (!q || q.answerIndex === null) throw notFound('Question not found');
    const order = shuffle(
      q.options.map((_, i) => i),
      seeded(variant)
    );
    const key: ChoiceKey = { index: order.indexOf(q.answerIndex), explanation: q.explanation };
    return {
      payload: { prompt: q.prompt, options: order.map((i) => q.options[i]), skill: q.skill.name },
      answer: { ...key },
      windowMs: WINDOW_MS,
    };
  });
}

function grade(answer: Prisma.JsonValue, response: QuizResponse) {
  const key = answer as unknown as ChoiceKey; // written by `build` above
  const reveal: ChoiceReveal = { answerIndex: key.index, explanation: key.explanation };
  return { correct: response.choice === key.index, reveal: { ...reveal } };
}

export const quizCard: CardDef<QuizResponse> = {
  xp: 2,
  response: quizResponse,
  async candidates(learner) {
    const rows = await prisma.question.findMany({
      where: {
        ...choiceWhere,
        // Only nodes of skill trees the learner may read: never a subject tree or another college's.
        skill: {
          retiredAt: null,
          tree: await readableTreesOf(learner.userId, 'SKILL'),
        },
        ...(learner.skillId ? { skillId: learner.skillId } : {}),
        // Before a node is passed only practice questions: the test bank stays unseen.
        OR: [{ practice: true }, { skillId: { in: [...learner.passed] } }],
      },
      select: { id: true, skillId: true },
    });
    // shortcut: loads every eligible id, fine for a bank of thousands; sample in SQL past that.
    return rows.map((r) => ({ ref: r.id, skillId: r.skillId }));
  },
  build,
  grade,
};

/**
 * Bring the learner's echo rows up to date: one per passed node (first due a day
 * after the pass, an old backlog spread out so creating a row never counts a
 * lapse), and one lapse for each echo left more than 48 hours past due, counted
 * once per due date, which can dim the node. The row stays due.
 */
export async function syncMemory(userId: string, now: Date): Promise<void> {
  const missing = await prisma.userSkillProgress.findMany({
    where: {
      userId,
      completedAt: { not: null },
      skill: { memories: { none: { userId } } },
    },
    orderBy: { completedAt: 'asc' },
    select: { skillId: true, completedAt: true },
  });
  if (missing.length > 0) {
    const due = firstEchoes(
      missing.map((p) => p.completedAt!),
      now
    );
    await prisma.nodeMemory.createMany({
      data: missing.map((p, i) => ({ userId, skillId: p.skillId, dueAt: due[i] })),
      skipDuplicates: true,
    });
  }
  const overdue = await prisma.nodeMemory.findMany({
    where: { userId, dueAt: { lt: now } },
    select: { id: true, skillId: true, dueAt: true, lapses: true, lapseCountedFor: true, rightInARow: true, dimmedAt: true },
  });
  const counted = overdue.filter((m) => lapses(m, false, now));
  // A node never passed (a sprint's missed topic) keeps its schedule but is never dimmed.
  const proven = await provenAmong(userId, counted.map((m) => m.skillId));
  // The dueAt guard makes a racing second read (or an answer that moved the date) a no-op.
  await prisma.$transaction(
    counted.map((m) =>
      prisma.nodeMemory.updateMany({
        where: {
          id: m.id,
          dueAt: m.dueAt,
          OR: [{ lapseCountedFor: null }, { lapseCountedFor: { not: m.dueAt } }],
        },
        data: {
          lapses: { increment: 1 },
          lapseCountedFor: m.dueAt,
          ...undimmedUnless(proven.has(m.skillId), dimAfter(m, 'lapse', now)),
        },
      })
    )
  );
}

/** Which of these nodes the learner has passed. */
async function provenAmong(userId: string, skillIds: string[]): Promise<Set<string>> {
  if (skillIds.length === 0) return new Set();
  const rows = await prisma.userSkillProgress.findMany({
    where: { userId, skillId: { in: skillIds }, completedAt: { not: null } },
    select: { skillId: true },
  });
  return new Set(rows.map((r) => r.skillId));
}

/** An unproven node's update never writes `dimmedAt` (undefined is skipped), so it stays null. */
function undimmedUnless<T extends { dimmedAt: Date | null }>(proven: boolean, update: T) {
  return proven ? update : { ...update, dimmedAt: undefined };
}

/** Due nodes, oldest due first, each with the question shown least recently in play. */
async function dueEchoes(learner: Learner) {
  await syncMemory(learner.userId, learner.now);
  const due = await prisma.nodeMemory.findMany({
    where: {
      userId: learner.userId,
      dueAt: { lte: learner.now },
      ...(learner.skillId ? { skillId: learner.skillId } : {}),
    },
    orderBy: { dueAt: 'asc' },
    select: { skillId: true },
  });
  if (due.length === 0) return [];
  return leastRecent(
    learner.userId,
    due.map((d) => d.skillId)
  );
}

/** For each node, its question the learner was shown least recently in play. */
export async function leastRecent(
  userId: string,
  skillIds: string[],
  db: Prisma.TransactionClient | typeof prisma = prisma
) {
  const questions = await db.question.findMany({
    // A tree the learner may no longer read (a college they left) deals no echo.
    where: {
      ...choiceWhere,
      skill: { retiredAt: null, tree: await readableTrees(userId, db) },
      skillId: { in: skillIds },
    },
    select: { id: true, skillId: true },
    orderBy: { id: 'asc' },
  });
  const shown = await db.playPrompt.groupBy({
    by: ['ref'],
    where: {
      userId,
      ref: { in: questions.map((q) => q.id) },
      issuedAt: { not: null },
    },
    _max: { issuedAt: true },
  });
  const lastShown = new Map(shown.map((s) => [s.ref, s._max.issuedAt?.getTime() ?? 0]));
  const out: { ref: string; skillId: string }[] = [];
  for (const skillId of skillIds) {
    const pick = questions
      .filter((q) => q.skillId === skillId)
      .sort((a, b) => (lastShown.get(a.id) ?? 0) - (lastShown.get(b.id) ?? 0))[0];
    if (pick) out.push({ ref: pick.id, skillId });
  }
  return out;
}

export const echoCard: CardDef<EchoResponse> = {
  xp: 3,
  response: echoResponse,
  candidates: dueEchoes,
  build,
  grade,
};

/**
 * Move the node's echo schedule after an answer, if it is still due (a second card for it changes nothing).
 * A relight answer (a dim node, on a Sunday) moves only the run and the dim mark: it was not due, so it counts no lapse.
 */
export async function recordEcho(
  tx: Prisma.TransactionClient,
  userId: string,
  skillId: string,
  response: unknown,
  correct: boolean,
  now: Date,
  relight = false
): Promise<void> {
  const mem = await tx.nodeMemory.findUnique({ where: { userId_skillId: { userId, skillId } } });
  if (!mem) return;
  if (relight) {
    if (!mem.dimmedAt || !isRelightDay(now)) return;
    await tx.nodeMemory.update({
      where: { id: mem.id },
      data: { ...dimAfter(mem, correct ? 'right' : 'wrong', now), ...(correct ? { lastRecalledAt: now } : {}) },
    });
    return;
  }
  if (mem.dueAt > now) return;
  const { confidence } = echoResponse.parse(response);
  const done = await tx.userSkillProgress.findFirst({
    where: { userId, skillId, completedAt: { not: null } },
    select: { id: true },
  });
  await tx.nodeMemory.update({
    where: { id: mem.id },
    data: undimmedUnless(done !== null, echoAfter(mem, correct, confidence, now)),
  });
}
