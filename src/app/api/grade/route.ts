import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { HttpError, badRequest, notFound, readJson, route } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { applyActivity, ensureProfile } from '@/lib/progress/service';
import { grader } from '@/lib/grader';
import { LANGUAGE_IDS } from '@/lib/grader/languages';
import { findChallenge } from '@/lib/grader/testbank';
import { RunnerError, type GraderResult } from '@/lib/grader/types';
import { fingerprint, similarity } from '@/lib/assessments/similarity';
import { graderEnabled } from '@/lib/grader/enabled';

// Submitted code runs in the Piston runner, never here; this route only talks to it.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Submissions are capped well below anything a real answer needs. */
const MAX_SOURCE = 20_000;

const bodySchema = z.object({
  challengeId: z.string().min(1),
  language: z.enum(LANGUAGE_IDS),
  source: z.string().max(MAX_SOURCE),
});

/**
 * Grade one coding submission.
 *
 * This is the only endpoint that executes code a user wrote, so it is the one
 * that most needs a name attached to it. A session is required and it is rate
 * limited per caller: a submission costs real CPU, and an unauthenticated loop
 * of them would be the cheapest way to hurt the server. The challenge pages are
 * behind the same gate, so nothing reachable in the product needs an anonymous
 * path here.
 *
 * The verdict is the server's. XP goes through `applyActivity`, the same path
 * every other reward uses, so the streak advances and the activity log records
 * it in the shape `/api/activity` aggregates. The client is never trusted to
 * report its own result.
 */
export const POST = route(async (request: Request) => {
  const user = await requireUser();

  // Checked before anything is parsed or run. See `graderEnabled` for why.
  if (!graderEnabled()) {
    throw new HttpError(503, 'Code grading is switched off on this deployment.');
  }

  // 20 submissions a minute is far above deliberate use and far below abuse.
  await enforce(callerKey(request, user.id), 20, 60_000);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) throw badRequest('challengeId, language and source are required');
  const { language } = parsed.data;

  // The challenge hangs its results off a skill node, so that node must exist
  // before any submitted code runs.
  const challengeDef = findChallenge(parsed.data.challengeId);
  if (!challengeDef) throw notFound('Unknown challenge');
  const starter = challengeDef.starters[language];
  if (starter === undefined) throw badRequest('This challenge is not offered in that language');
  const node = await prisma.skillNode.findFirst({
    where: { slug: challengeDef.skill, retiredAt: null, tree: { slug: 'web-development' } },
    select: { id: true },
  });
  if (!node) throw new HttpError(503, 'This challenge is not linked to a skill yet.');

  // A runner failure is not a verdict: answer 503 and write nothing.
  const challenge = challengeDef;
  let result: GraderResult;
  try {
    result = await grader.grade(parsed.data.source, language, challenge);
  } catch (err) {
    if (!(err instanceof RunnerError)) throw err;
    console.error('[grade] the code runner failed', err);
    throw new HttpError(503, 'The code runner is unavailable right now. Try again in a moment.');
  }

  // Overlap with other learners' earlier passes. A signal for a reviewer only:
  // it never touches the verdict, the XP or the response, and a failure here
  // leaves the grade intact. Looked up before the transaction so a failed query
  // cannot abort it.
  let prints: number[] = [];
  let match: { similarity: number; similarToId: string } | null = null;
  if (result.passed) {
    try {
      prints = fingerprint(parsed.data.source);
      // Starter code is shared by everyone, so it is taken out of both sides.
      const boilerplate = new Set(fingerprint(starter));
      const strip = (p: number[]) => p.filter((h) => !boilerplate.has(h));
      const mine = strip(prints);
      // shortcut: compares against the latest 200 passes in memory, move to an indexed lookup when a challenge has thousands of passes
      const others = await prisma.codeSubmission.findMany({
        where: { challengeId: challenge.id, userId: { not: user.id } },
        orderBy: { createdAt: 'desc' },
        take: 200,
        select: { id: true, fingerprint: true },
      });
      for (const other of others) {
        const score = similarity(mine, strip(other.fingerprint));
        if (score > (match?.similarity ?? 0)) match = { similarity: score, similarToId: other.id };
      }
    } catch {
      match = null;
    }
  }

  // Every attempt is logged; the latest verdict is upserted; XP is awarded only
  // the first time the challenge is passed.
  let xpAwarded = 0;
  const assessmentId = `code:${challenge.id}`;
  await prisma.$transaction(async (tx) => {
    await ensureProfile(tx, user.id);

    // Coding challenges live in the test bank, not the skill tree, so the
    // Assessment row exists only to hang results off. It is created once.
    await tx.assessment.upsert({
      where: { id: assessmentId },
      update: {},
      create: {
        id: assessmentId,
        type: 'CODING',
        title: challenge.title,
        description: 'Coding challenge graded by the code runner.',
        skillId: node.id,
        difficulty: 'INTERMEDIATE',
        points: result.maxScore,
      },
    });

    const previous = await tx.assessmentResult.findUnique({
      where: { userId_assessmentId: { userId: user.id, assessmentId } },
      select: { passed: true },
    });
    const firstPass = result.passed && !previous?.passed;

    await tx.assessmentResult.upsert({
      where: { userId_assessmentId: { userId: user.id, assessmentId } },
      update: { score: result.score, maxScore: result.maxScore, passed: result.passed },
      create: {
        userId: user.id,
        assessmentId,
        score: result.score,
        maxScore: result.maxScore,
        timeSpent: 0,
        passed: result.passed,
      },
    });

    if (result.passed) {
      await tx.codeSubmission.create({
        data: {
          userId: user.id,
          challengeId: challenge.id,
          source: parsed.data.source,
          fingerprint: prints,
          similarity: match?.similarity ?? 0,
          similarToId: match?.similarToId ?? null,
        },
      });
    }

    if (firstPass) xpAwarded = challenge.xp ?? 0;

    await applyActivity(tx, user.id, {
      action: result.passed ? 'assessment.passed' : 'assessment.attempted',
      xp: xpAwarded,
      details: { challengeId: challenge.id, title: challenge.title, score: result.score },
    });
  });

  // `result` already carries detail for sample cases only, so hidden expected
  // values never leave the server.
  return NextResponse.json({
    passed: result.passed,
    passedCount: result.passedCount,
    total: result.total,
    score: result.score,
    maxScore: result.maxScore,
    results: result.results,
    compileError: result.compileError,
    xpAwarded,
  });
});
