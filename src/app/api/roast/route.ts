import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { conflict, notFound, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { roast } from '@/lib/play/roast';
import { findChallenge } from '@/lib/grader/testbank';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const query = z.object({ submission: z.string().min(1).max(64) });

/**
 * Rows from before history was kept have no language. Those count as JavaScript only
 * when the source still opens like the challenge's JavaScript starter (its first line).
 */
function isJavaScript(row: { language: string | null; source: string; challengeId: string }): boolean {
  if (row.language) return row.language === 'javascript';
  const starter = findChallenge(row.challengeId)?.starters.javascript;
  const head = starter?.split('\n').find((l) => l.trim())?.trim();
  return !!head && row.source.split('\n').some((l) => l.trim() === head);
}

/**
 * A short readability roast of the caller's own passing JavaScript submission.
 * Reads one row, pays no XP and stores nothing.
 */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`roast:${user.id}`, 30, 3_600_000);
  const { submission } = query.parse({
    submission: new URL(req.url).searchParams.get('submission') ?? '',
  });
  const row = await prisma.codeSubmission.findFirst({
    where: { id: submission, userId: user.id },
    select: { source: true, passed: true, language: true, challengeId: true },
  });
  if (!row) throw notFound('Submission not found');
  if (!row.passed) throw conflict('Pass the challenge first, then ask for a roast.');
  if (!isJavaScript(row)) throw conflict('Roasts are for JavaScript only.');
  return NextResponse.json(roast(row.source));
});
