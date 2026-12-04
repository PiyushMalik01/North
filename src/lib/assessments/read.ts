import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { settleIfExpired } from '@/lib/assessments/clock';
import { drawChallenge } from '@/lib/assessments/coding';
import { isSitting } from '@/lib/assessments/defaults';
import { RESUME_WINDOW_MS, resolveNode } from '@/lib/assessments/node';
import { readableTrees } from '@/lib/skills/access';
import type {
  AssessmentSummary,
  AttemptDTO,
  AttemptSectionDTO,
  CodingSectionDTO,
  ReviewItem,
  SectionKind,
  ServedQuestion,
} from '@/lib/assessments/types';

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * The learner's own attempt with its sections and the test's section rules.
 * Anyone else's is a 404, and so is one on a tree the learner may no longer read.
 */
export async function loadOwned(db: Db, userId: string, attemptId: string) {
  const tree = await readableTrees(userId, db);
  const attempt = await db.assessmentAttempt.findFirst({
    where: { id: attemptId, userId, assessment: { OR: [{ skill: { tree } }, { tree }, { branch: { tree } }] } },
    include: {
      sections: true,
      assessment: {
        select: {
          id: true,
          type: true,
          title: true,
          sections: true,
          skill: { select: { id: true, xp: true, passPercent: true } },
        },
      },
    },
  });
  if (!attempt) throw notFound('Attempt not found');
  return attempt;
}

/** Questions in the order they were drawn, as the learner sees them. */
export async function servedQuestions(db: Db, ids: string[]): Promise<ServedQuestion[]> {
  const rows = await db.question.findMany({
    where: { id: { in: ids } },
    select: { id: true, prompt: true, options: true },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** A coding test is offered only while it can be sat: the runner is on and the skill has a challenge. */
const offered = (s: { kind: string }, node: { slug: string; treeSlug: string }) =>
  s.kind !== 'CODING' || drawChallenge(node) !== null;

/** What was stored when the code was submitted; the source stays hidden until the result is shown. */
function codingOf(answers: unknown, graded: boolean): CodingSectionDTO | undefined {
  if (!answers || typeof answers !== 'object') return undefined;
  const { source, ...rest } = answers as CodingSectionDTO;
  return graded ? { ...rest, source } : rest;
}

export async function readSummary(userId: string, ref: string): Promise<AssessmentSummary> {
  const found = await resolveNode(userId, ref);
  const node = await prisma.skillNode.findUniqueOrThrow({
    where: { id: found.id },
    select: { name: true, passPercent: true, slug: true, tree: { select: { slug: true } } },
  });
  const assessment = await prisma.assessment.findFirst({
    where: { skillId: found.id, type: 'SKILL' },
    select: {
      id: true,
      sections: { orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!assessment) {
    return {
      name: node.name,
      hasTest: false,
      passPercent: node.passPercent,
      sections: [],
      best: null,
      attempt: null,
      latest: null,
    };
  }

  const [best, attempt, latest] = await Promise.all([
    prisma.assessmentResult.findUnique({
      where: { userId_assessmentId: { userId, assessmentId: assessment.id } },
      select: { score: true, passed: true },
    }),
    prisma.assessmentAttempt.findFirst({
      where: {
        userId,
        assessmentId: assessment.id,
        OR: [
          { status: 'PENDING_REVIEW' },
          { status: 'IN_PROGRESS', startedAt: { gt: new Date(Date.now() - RESUME_WINDOW_MS) } },
        ],
      },
      orderBy: { startedAt: 'desc' },
      select: { id: true, status: true },
    }),
    // The newest attempt that is not an abandoned one, so a graded result can be reopened.
    prisma.assessmentAttempt.findFirst({
      where: {
        userId,
        assessmentId: assessment.id,
        OR: [
          { status: { not: 'IN_PROGRESS' } },
          { startedAt: { gt: new Date(Date.now() - RESUME_WINDOW_MS) } },
        ],
      },
      orderBy: { startedAt: 'desc' },
      select: { id: true, status: true },
    }),
  ]);

  return {
    name: node.name,
    hasTest: true,
    passPercent: node.passPercent,
    sections: assessment.sections
      .filter((s) => offered(s, { slug: node.slug, treeSlug: node.tree.slug }))
      .map((s) => ({
        kind: s.kind as SectionKind,
        weight: s.weight,
        questionCount: s.questionCount,
        timeLimitSec: s.timeLimitSec,
      })),
    best: best ? { scorePercent: best.score, passed: best.passed } : null,
    attempt,
    latest,
  };
}

export async function readAttempt(userId: string, attemptId: string): Promise<AttemptDTO> {
  await settleIfExpired(userId, attemptId);
  const attempt = await loadOwned(prisma, userId, attemptId);
  const graded = attempt.status === 'GRADED';
  const mock = isSitting(attempt.assessment.type);
  const specs = new Map(attempt.assessment.sections.map((s) => [s.kind, s]));

  const questions = graded
    ? new Map(
        (
          await prisma.question.findMany({
            where: {
              id: {
                in: attempt.sections.flatMap((s) => (s.kind === 'CODING' ? [] : s.questionIds)),
              },
            },
          })
        ).map((q) => [q.id, q])
      )
    : null;

  const order = (kind: string) => specs.get(kind as SectionKind)?.sortOrder ?? 0;
  const sections = [...attempt.sections]
    .sort((a, b) => order(a.kind) - order(b.kind))
    .map((s): AttemptSectionDTO => {
      const spec = specs.get(s.kind);
      const chosen = Array.isArray(s.answers) ? s.answers : [];
      const review: ReviewItem[] | null =
        questions && s.kind !== 'REASONING' && s.kind !== 'CODING'
          ? s.questionIds.flatMap((id, i) => {
              const q = questions.get(id);
              if (!q) return [];
              const pick = chosen[i];
              return {
                prompt: q.prompt,
                options: q.options,
                chosen: typeof pick === 'number' ? pick : null,
                correct: q.answerIndex,
                explanation: q.explanation,
              };
            })
          : null;
      return {
        kind: s.kind as SectionKind,
        weight: spec?.weight ?? 0,
        questionCount: s.questionIds.length,
        timeLimitSec: spec?.timeLimitSec ?? null,
        opened: s.startedAt !== null,
        submitted: s.submittedAt !== null,
        needsReview: s.needsReview,
        score: graded ? s.score : null,
        maxScore: s.maxScore,
        feedback: graded ? s.feedback : null,
        review,
        ...(s.kind === 'CODING' ? { coding: codingOf(s.answers, graded) } : {}),
        // A mock's autosaved choices, so a reload picks up where the learner was.
        ...(mock && !s.submittedAt && s.kind !== 'CODING'
          ? { saved: chosen as (number | null)[] }
          : {}),
      };
    });

  return {
    id: attempt.id,
    status: attempt.status,
    startedAt: attempt.startedAt.toISOString(),
    scorePercent: graded ? attempt.scorePercent : null,
    passed: graded ? attempt.passed : null,
    xpAwarded: graded ? attempt.xpAwarded : 0,
    sections,
    ...(mock
      ? {
          type: attempt.assessment.type as 'MOCK' | 'BOSS' | 'SPRINT',
          title: attempt.assessment.title,
          deadlineAt: attempt.deadlineAt?.toISOString() ?? null,
          now: new Date().toISOString(),
        }
      : {}),
  };
}
