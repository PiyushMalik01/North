import { NextResponse } from 'next/server';
import { route, readJson } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { review } from '@/lib/challenges/judging';
import { reviewSchema } from '@/lib/challenges/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const input = reviewSchema.parse(await readJson(req));
  const { id } = await ctx.params;
  return NextResponse.json({ ok: true, submission: await review(user.id, id.slice(0, 64), input) });
});
