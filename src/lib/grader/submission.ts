import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { fingerprint, similarity } from '@/lib/assessments/similarity';
import type { GraderResult } from '@/lib/grader/types';

/** Submissions are capped well below anything a real answer needs. */
export const MAX_SOURCE = 20_000;

/** The columns of a `CodeSubmission` that come from comparing a pass with other learners' passes. */
export interface SimilaritySignal {
  fingerprint: number[];
  similarity: number;
  similarToId: string | null;
}

/**
 * Overlap with other learners' earlier passes. A signal for a reviewer only: it
 * never touches the verdict, the XP or the response, and a failure here leaves
 * the grade intact. Call it before the write transaction so a failed query
 * cannot abort it.
 */
export async function similaritySignal(
  userId: string,
  challengeId: string,
  source: string,
  starter: string
): Promise<SimilaritySignal> {
  let prints: number[] = [];
  try {
    prints = fingerprint(source);
    // Starter code is shared by everyone, so it is taken out of both sides.
    const boilerplate = new Set(fingerprint(starter));
    const strip = (p: number[]) => p.filter((h) => !boilerplate.has(h));
    const mine = strip(prints);
    // shortcut: compares against the latest 200 passes in memory, move to an indexed lookup when a challenge has thousands of passes
    const others = await prisma.codeSubmission.findMany({
      where: { challengeId, passed: true, userId: { not: userId } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { id: true, fingerprint: true },
    });
    let best = 0;
    let similarToId: string | null = null;
    for (const other of others) {
      const score = similarity(mine, strip(other.fingerprint));
      if (score > best) {
        best = score;
        similarToId = other.id;
      }
    }
    return { fingerprint: prints, similarity: best, similarToId };
  } catch {
    return { fingerprint: prints, similarity: 0, similarToId: null };
  }
}

/** How many submissions a learner keeps per challenge. */
export const HISTORY_LIMIT = 30;

/**
 * Store one graded submission, pass or fail, and trim that learner's history
 * for the challenge. The one write both /api/grade and the assessment engine
 * use. Call it only with a verdict: a runner failure is not one and stores
 * nothing. `signal` is null for a fail, so only passes carry a fingerprint.
 */
export async function recordSubmission(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    challengeId: string;
    language: string;
    source: string;
    result: Pick<GraderResult, 'passed' | 'passedCount' | 'total'>;
    signal: SimilaritySignal | null;
    /** Practice screen only: ms since the learner opened the challenge in this sitting. */
    elapsedMs?: number;
  }
): Promise<void> {
  const { userId, challengeId, result } = input;
  await tx.codeSubmission.create({
    data: {
      userId,
      challengeId,
      language: input.language,
      source: input.source,
      passed: result.passed,
      passedCount: result.passedCount,
      total: result.total,
      elapsedMs: input.elapsedMs,
      ...input.signal,
    },
  });
  // shortcut: keeps the latest 30 per learner and challenge, move to cold storage if history ever needs to be complete
  // similarToId is a plain column, so a pruned row can be named by one but breaks no foreign key.
  const stale = await tx.codeSubmission.findMany({
    where: { userId, challengeId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: HISTORY_LIMIT,
    select: { id: true },
  });
  if (stale.length > 0) {
    await tx.codeSubmission.deleteMany({
      where: { userId, challengeId, id: { in: stale.map((r) => r.id) } },
    });
  }
}
