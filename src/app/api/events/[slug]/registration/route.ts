import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { register, unregister } from '@/lib/events/registration';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`event-register:${callerKey(req, user.id)}`, 30, 24 * 60 * 60 * 1000);
  const { slug } = await ctx.params;
  return NextResponse.json({ ok: true, ...(await register(user.id, slug)) }, { status: 201 });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`event-register:${callerKey(req, user.id)}`, 30, 24 * 60 * 60 * 1000);
  const { slug } = await ctx.params;
  return NextResponse.json({ ok: true, ...(await unregister(user.id, slug)) });
});
