import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { unvote, vote } from '@/lib/challenges/entries';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`challenge-vote:${user.id}`, 100, 24 * 60 * 60 * 1000);
  const { id } = await ctx.params;
  await vote(user.id, id.slice(0, 64));
  return NextResponse.json({ ok: true }, { status: 201 });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await unvote(user.id, id.slice(0, 64));
  return NextResponse.json({ ok: true });
});
