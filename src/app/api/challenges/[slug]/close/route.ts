import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { closeJudging } from '@/lib/challenges/judging';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  return NextResponse.json({ ok: true, challenge: await closeJudging(user.id, slug.slice(0, 100)) });
});
