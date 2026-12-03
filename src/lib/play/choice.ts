import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import type { CardDef, Learner } from '@/lib/play/cards';
import { echoAfter, ECHO_LAPSE_MS, firstEcho, seeded } from '@/lib/play/rules';
import type { ChoiceReveal, EchoResponse, QuizResponse } from '@/lib/play/types';

/** QUIZ and ECHO: one multiple-choice question from the bank. */

const WINDOW_MS = 30_000;

/** A live multiple-choice question on a live, published node. */
const choiceWhere = {
  kind: { in: ['QUIZ', 'RAPID_FIRE'] },
  retiredAt: null,
  answerIndex: { not: null },
  skill: { retiredAt: null, tree: { published: true } },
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

/** Options shuffled by the variant, so the key is stable for the prompt. */
async function build(ref: string, variant: number) {
  const q = await prisma.question.findFirst({
    where: { id: ref, ...choiceWhere },
    select: {
      prompt: true,
      options: true,
      answerIndex: true,
      explanation: true,
      skill: { select: { name: true } },
    },
  });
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
 * after the pass), and one lapse for each echo left more than 48 hours past due,
 * counted once per due date. The row stays due.
 */
export async function syncMemory(userId: string, now: Date): Promise<void> {
  const passed = await prisma.userSkillProgress.findMany({
    where: { userId, completedAt: { not: null } },
    select: { skillId: true, completedAt: true },
  });
  if (passed.length === 0) return;
  await prisma.nodeMemory.createMany({
    data: passed.map((p) => ({ userId, skillId: p.skillId, dueAt: firstEcho(p.completedAt!) })),
    skipDuplicates: true,
  });
  await prisma.$executeRaw`
    UPDATE "NodeMemory"
    SET "lapses" = "lapses" + 1, "lapseCountedFor" = "dueAt", "updatedAt" = ${now}
    WHERE "userId" = ${userId}
      AND "dueAt" < ${new Date(now.getTime() - ECHO_LAPSE_MS)}
      AND "lapseCountedFor" IS DISTINCT FROM "dueAt"`;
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
  const questions = await prisma.question.findMany({
    where: { ...choiceWhere, skillId: { in: due.map((d) => d.skillId) } },
    select: { id: true, skillId: true },
    orderBy: { id: 'asc' },
  });
  const shown = await prisma.playPrompt.groupBy({
    by: ['ref'],
    where: {
      userId: learner.userId,
      ref: { in: questions.map((q) => q.id) },
      issuedAt: { not: null },
    },
    _max: { issuedAt: true },
  });
  const lastShown = new Map(shown.map((s) => [s.ref, s._max.issuedAt?.getTime() ?? 0]));
  const out: { ref: string; skillId: string }[] = [];
  for (const { skillId } of due) {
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

/** Move the node's echo schedule after an answer, if it is still due (a second card for it changes nothing). */
export async function recordEcho(
  tx: Prisma.TransactionClient,
  userId: string,
  skillId: string,
  response: unknown,
  correct: boolean,
  now: Date
): Promise<void> {
  const mem = await tx.nodeMemory.findUnique({ where: { userId_skillId: { userId, skillId } } });
  if (!mem || mem.dueAt > now) return;
  const { confidence } = echoResponse.parse(response);
  await tx.nodeMemory.update({
    where: { id: mem.id },
    data: echoAfter(mem, correct, confidence, now),
  });
}
