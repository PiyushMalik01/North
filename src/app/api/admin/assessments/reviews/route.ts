import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { reviewSection } from '@/lib/assessments/grading';

export const dynamic = 'force-dynamic';

const PAGE = 50;

/** Written answers waiting for a person, oldest first. */
export const GET = route(async () => {
  await requireAdmin();

  const rows = await prisma.attemptSection.findMany({
    where: { needsReview: true, attempt: { status: 'PENDING_REVIEW' } },
    orderBy: { submittedAt: 'asc' },
    take: PAGE,
    select: {
      id: true,
      answers: true,
      submittedAt: true,
      confidence: true,
      feedback: true,
      questionIds: true,
      attempt: {
        select: {
          user: { select: { name: true } },
          assessment: { select: { title: true, skill: { select: { name: true } } } },
        },
      },
    },
  });
  const questions = await prisma.question.findMany({
    where: { id: { in: rows.flatMap((r) => r.questionIds.slice(0, 1)) } },
    select: { id: true, prompt: true, rubric: true },
  });
  const byId = new Map(questions.map((q) => [q.id, q]));

  return NextResponse.json({
    items: rows.map((r) => {
      const question = byId.get(r.questionIds[0] ?? '');
      return {
        id: r.id,
        learner: r.attempt.user.name ?? 'Unnamed learner',
        // A tree-wide test has no node; its title names it.
        skill: r.attempt.assessment.skill?.name ?? r.attempt.assessment.title,
        submittedAt: r.submittedAt?.toISOString() ?? null,
        prompt: question?.prompt ?? '',
        rubric: question?.rubric ?? [],
        answer: typeof r.answers === 'string' ? r.answers : '',
        suggestion:
          r.confidence === null ? null : { confidence: r.confidence, feedback: r.feedback ?? '' },
      };
    }),
  });
});

const reviewSchema = z.object({
  sectionId: z.string().min(1).max(64),
  scorePercent: z.number().int().min(0).max(100),
  feedback: z.string().trim().min(1).max(1000),
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const { sectionId, scorePercent, feedback } = reviewSchema.parse(await readJson(req));
  await reviewSection(admin.id, sectionId, { scorePercent, feedback });
  return NextResponse.json({ ok: true });
});
