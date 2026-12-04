import type { Prisma } from '@prisma/client';
import type { prisma } from '@/lib/prisma';

type Tx = Prisma.TransactionClient;
type Db = Tx | typeof prisma;

export interface Miss {
  skillId: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  chosen: number | null;
  explanation: string | null;
}

/** The questions of a sprint answered wrong or left blank, in the order dealt. */
export async function missesOf(tx: Db, attemptId: string): Promise<Miss[]> {
  const sections = await tx.attemptSection.findMany({
    where: { attemptId, kind: 'QUIZ' },
    select: { questionIds: true, answers: true },
  });
  const rows = await tx.question.findMany({
    where: { id: { in: sections.flatMap((s) => s.questionIds) } },
  });
  const byId = new Map(rows.map((q) => [q.id, q]));
  return sections.flatMap((s) => {
    const saved = Array.isArray(s.answers) ? (s.answers as unknown[]) : [];
    return s.questionIds.flatMap((id, i) => {
      const q = byId.get(id);
      const pick = typeof saved[i] === 'number' ? (saved[i] as number) : null;
      if (!q || q.answerIndex === null || pick === q.answerIndex) return [];
      return [
        {
          skillId: q.skillId,
          prompt: q.prompt,
          options: q.options,
          answerIndex: q.answerIndex,
          chosen: pick,
          explanation: q.explanation,
        },
      ];
    });
  });
}

/**
 * Make every topic a sprint missed due for an echo now: create its row, or pull
 * a later `dueAt` forward. Never pushes a date back and never touches box,
 * lapses or the dim fields. Runs once, inside the grading transaction.
 */
export async function scheduleEchoes(
  tx: Tx,
  userId: string,
  attemptId: string,
  now: Date
): Promise<void> {
  const skillIds = [...new Set((await missesOf(tx, attemptId)).map((m) => m.skillId))];
  if (skillIds.length === 0) return;
  await tx.nodeMemory.createMany({
    data: skillIds.map((skillId) => ({ userId, skillId, dueAt: now })),
    skipDuplicates: true,
  });
  await tx.nodeMemory.updateMany({
    where: { userId, skillId: { in: skillIds }, dueAt: { gt: now } },
    data: { dueAt: now },
  });
}
