import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { notFound, route } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

/** One of the caller's own submissions with its source. Someone else's id is a 404, not a 403. */
export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const row = await prisma.codeSubmission.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      challengeId: true,
      language: true,
      passed: true,
      passedCount: true,
      total: true,
      createdAt: true,
      source: true,
    },
  });
  if (!row) throw notFound('Submission not found');
  return NextResponse.json({ ...row, language: row.language ?? 'javascript' });
});
