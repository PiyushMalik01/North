import type { AssessmentSectionKind, Difficulty, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { lockUser } from '@/lib/progress/service';
import { readableTrees } from '@/lib/skills/access';
import { assertUnlocked } from '@/lib/skills/service';
import { closeExpired } from '@/lib/assessments/clock';
import { drawChallenge } from '@/lib/assessments/coding';
import { MOCK_DEFAULTS, mockSections } from '@/lib/assessments/defaults';
import { resolveNode } from '@/lib/assessments/node';
import { readAttempt } from '@/lib/assessments/read';
import { shuffle } from '@/lib/assessments/scoring';
import type { AttemptDTO } from '@/lib/assessments/types';

type Tx = Prisma.TransactionClient;

export type MockTarget = { skillId: string } | { treeSlug: string };

export const mockId = (scope: 'skill' | 'tree', id: string) => `mock:${scope}:${id}`;

/**
 * The practice questions a mock may deal: multiple choice, live, never the
 * proving bank (`practice: false`), whose answers a mock would give away.
 */
export const mockPool = {
  practice: true,
  retiredAt: null,
  kind: { in: ['QUIZ' as const, 'RAPID_FIRE' as const] },
  answerIndex: { not: null },
  skill: { retiredAt: null },
} satisfies Prisma.QuestionWhereInput;

/** One per question, round-robin over the topics so no single one fills the paper. */
export function spread(byTopic: string[][], count: number): string[] {
  const queues = shuffle(byTopic.map((ids) => shuffle(ids)));
  const out: string[] = [];
  for (let round = 0; out.length < count && queues.some((q) => q.length > round); round++) {
    for (const q of queues) if (round < q.length && out.length < count) out.push(q[round]);
  }
  return out;
}

export async function ensureSitting(
  tx: Tx,
  row: {
    id: string;
    type: 'MOCK' | 'BOSS' | 'SPRINT';
    title: string;
    description: string;
    difficulty: Difficulty;
    minutes: number;
  },
  target: { skillId: string } | { treeId: string } | { branchId: string },
  sections: { kind: AssessmentSectionKind; sortOrder: number; weight: number; questionCount: number }[]
) {
  await tx.assessment.createMany({
    data: [
      {
        id: row.id,
        type: row.type,
        title: row.title,
        description: row.description,
        difficulty: row.difficulty,
        timeLimit: row.minutes,
        points: 0,
        ...target,
      },
    ],
    skipDuplicates: true,
  });
  await tx.assessmentSection.createMany({
    data: sections.map((s) => ({ ...s, assessmentId: row.id })),
    skipDuplicates: true,
  });
  return tx.assessment.findUniqueOrThrow({
    where: { id: row.id },
    select: { id: true, timeLimit: true, sections: true },
  });
}

/** Start a mock, or hand back the one still on the clock. An expired one is closed first. */
export async function startMock(userId: string, target: MockTarget): Promise<AttemptDTO> {
  const node = 'skillId' in target ? await resolveNode(userId, target.skillId) : null;
  const attemptId = await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    let assessment: Awaited<ReturnType<typeof ensureSitting>>;
    let topics: string[][];
    let challenge: ReturnType<typeof drawChallenge> = null;

    if (node) {
      await assertUnlocked(tx, userId, node);
      const n = await tx.skillNode.findUniqueOrThrow({
        where: { id: node.id },
        select: {
          id: true,
          slug: true,
          name: true,
          difficulty: true,
          tree: { select: { slug: true } },
        },
      });
      challenge = drawChallenge({ slug: n.slug, treeSlug: n.tree.slug });
      const { questions, minutes } = MOCK_DEFAULTS.skill;
      assessment = await ensureSitting(
        tx,
        {
          id: mockId('skill', n.id),
          type: 'MOCK',
          title: `Mock OA: ${n.name}`,
          description: `Timed practice for ${n.name}. It proves nothing and pays no XP.`,
          difficulty: n.difficulty,
          minutes,
        },
        { skillId: n.id },
        mockSections(questions, true)
      );
      topics = [
        (
          await tx.question.findMany({
            where: { ...mockPool, skillId: n.id },
            select: { id: true },
          })
        ).map((q) => q.id),
      ];
    } else {
      const slug = (target as { treeSlug: string }).treeSlug;
      const tree = await tx.skillTree.findFirst({
        where: { AND: [{ slug, kind: 'SUBJECT' }, await readableTrees(userId, tx)] },
        select: { id: true, name: true },
      });
      if (!tree) throw notFound('Subject not found');
      const { questions, minutes } = MOCK_DEFAULTS.tree;
      assessment = await ensureSitting(
        tx,
        {
          id: mockId('tree', tree.id),
          type: 'MOCK',
          title: `Mock exam: ${tree.name}`,
          description: `Timed practice across ${tree.name}. It proves nothing and pays no XP.`,
          difficulty: 'INTERMEDIATE',
          minutes,
        },
        { treeId: tree.id },
        mockSections(questions, false)
      );
      const rows = await tx.question.findMany({
        where: { ...mockPool, skill: { retiredAt: null, treeId: tree.id } },
        select: { id: true, skillId: true },
      });
      const grouped = new Map<string, string[]>();
      for (const r of rows) grouped.set(r.skillId, [...(grouped.get(r.skillId) ?? []), r.id]);
      topics = [...grouped.values()];
    }

    const running = await tx.assessmentAttempt.findFirst({
      where: { userId, assessmentId: assessment.id, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
    });
    if (running && !(await closeExpired(tx, running.id))) return running.id;

    const quiz = assessment.sections.find((s) => s.kind === 'QUIZ');
    const want = quiz?.questionCount ?? 0;
    const dealt = spread(topics, want);
    if (dealt.length < Math.min(want, MOCK_DEFAULTS.minQuestions)) {
      throw conflict('This mock is not ready yet: it needs more practice questions.');
    }
    const sections: Prisma.AttemptSectionCreateWithoutAttemptInput[] = [
      { kind: 'QUIZ', questionIds: dealt, maxScore: dealt.length },
    ];
    // Fixed for the attempt: no runner or no challenge means no coding section.
    if (challenge && assessment.sections.some((s) => s.kind === 'CODING')) {
      sections.push({
        kind: 'CODING',
        questionIds: [challenge.id],
        maxScore: challenge.tests.length,
      });
    }
    const minutes = assessment.timeLimit ?? MOCK_DEFAULTS.skill.minutes;
    const now = Date.now();
    const created = await tx.assessmentAttempt.create({
      data: {
        userId,
        assessmentId: assessment.id,
        startedAt: new Date(now),
        deadlineAt: new Date(now + minutes * 60_000),
        sections: { create: sections },
      },
      select: { id: true },
    });
    return created.id;
  });
  return readAttempt(userId, attemptId);
}
