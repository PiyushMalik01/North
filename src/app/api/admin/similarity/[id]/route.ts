import { NextResponse } from 'next/server';
import { notFound, route } from '@/lib/api/errors';
import { requireAdmin } from '@/lib/api/guard';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const pick = {
  id: true,
  source: true,
  language: true,
  createdAt: true,
  user: { select: { name: true, email: true } },
} as const;

/** Both sources of a flagged pair, for side-by-side review. Admin only; sources never reach learners. */
export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const id = (await ctx.params).id.slice(0, 64);
  const row = await prisma.codeSubmission.findUnique({
    where: { id },
    select: { ...pick, similarity: true, similarToId: true },
  });
  if (!row) throw notFound('Submission not found');
  const other = row.similarToId
    ? await prisma.codeSubmission.findUnique({ where: { id: row.similarToId }, select: pick })
    : null;
  const side = (s: typeof other) =>
    s && {
      id: s.id,
      source: s.source,
      language: s.language,
      at: s.createdAt.toISOString(),
      who: s.user.name ?? s.user.email,
    };
  return NextResponse.json({
    similarity: row.similarity,
    submission: side(row),
    matched: side(other),
  });
});
