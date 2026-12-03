import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { loadRecommendations } from '@/lib/recommend/service';

export const dynamic = 'force-dynamic';

const query = z.object({ limit: z.coerce.number().int().min(1).max(20).default(5) });

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const { limit } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await loadRecommendations(user.id, limit));
});
