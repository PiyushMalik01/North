import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { collegeIdOf, deleteBroadcast } from '@/lib/broadcasts/service';

export const dynamic = 'force-dynamic';

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ slug: string; id: string }> }) => {
  const user = await requireUser();
  const { slug, id } = await ctx.params;
  await deleteBroadcast(user, await collegeIdOf(slug), id.slice(0, 64));
  return NextResponse.json({ ok: true });
});
