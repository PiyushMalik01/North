import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { HISTORY_LIMIT } from '@/lib/grader/submission';

export const dynamic = 'force-dynamic';

const query = z.object({ challengeId: z.string().min(1).max(100) });

/**
 * The caller's own earlier submissions to one challenge, newest first. Reading
 * history runs no code, so it works while the runner is off. An unknown
 * challenge id answers an empty list: rows exist only for real challenges, and
 * a challenge dropped from the bank should not lock a learner out of their work.
 * Fingerprint and similarity are for reviewers and never leave the server.
 */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const { challengeId } = query.parse({
    challengeId: new URL(req.url).searchParams.get('challengeId') ?? '',
  });
  const submissions = await prisma.codeSubmission.findMany({
    where: { userId: user.id, challengeId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: HISTORY_LIMIT,
    select: { id: true, language: true, passed: true, passedCount: true, total: true, elapsedMs: true, createdAt: true },
  });
  // language is null for rows written before history was kept; it was not recorded then.
  // `now` lets the client place its own sitting on the server clock, so skew cannot hide or invent a ghost.
  return NextResponse.json({ submissions, now: Date.now() });
});
