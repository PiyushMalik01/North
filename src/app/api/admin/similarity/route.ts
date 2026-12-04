import { NextResponse } from 'next/server';
import { z } from 'zod';
import { route } from '@/lib/api/errors';
import { requireAdmin } from '@/lib/api/guard';
import { prisma } from '@/lib/prisma';
import { findChallenge } from '@/lib/grader/testbank';

export const dynamic = 'force-dynamic';

const PAGE = 50;
const query = z.object({
  min: z.coerce.number().min(0.3).max(1).catch(0.6),
  cursor: z.string().max(64).optional(),
});

/**
 * Coding submissions whose structure overlaps an earlier pass by someone else.
 * A signal for a reviewer, never a verdict: names, strings and numbers are
 * normalised away, so short or textbook answers can match honestly.
 */
export const GET = route(async (req: Request) => {
  await requireAdmin();
  const p = new URL(req.url).searchParams;
  const { min, cursor } = query.parse({
    min: p.get('min') ?? undefined,
    cursor: p.get('cursor') ?? undefined,
  });
  const rows = await prisma.codeSubmission.findMany({
    where: { similarity: { gte: min }, similarToId: { not: null } },
    orderBy: [{ similarity: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      challengeId: true,
      similarity: true,
      language: true,
      createdAt: true,
      similarToId: true,
      user: { select: { name: true, email: true } },
    },
  });
  const page = rows.slice(0, PAGE);
  const others = await prisma.codeSubmission.findMany({
    where: { id: { in: page.map((r) => r.similarToId!) } },
    select: { id: true, createdAt: true, user: { select: { name: true, email: true } } },
  });
  const byId = new Map(others.map((o) => [o.id, o]));
  return NextResponse.json({
    items: page.map((r) => {
      const other = byId.get(r.similarToId!);
      return {
        id: r.id,
        challenge: findChallenge(r.challengeId)?.title ?? r.challengeId,
        similarity: r.similarity,
        language: r.language,
        at: r.createdAt.toISOString(),
        who: r.user.name ?? r.user.email,
        matchedId: r.similarToId,
        matchedWho: other ? (other.user.name ?? other.user.email) : 'a deleted submission',
        matchedAt: other?.createdAt.toISOString() ?? null,
      };
    }),
    nextCursor: rows.length > PAGE ? page[page.length - 1].id : null,
  });
});
