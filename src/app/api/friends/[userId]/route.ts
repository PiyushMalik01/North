import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { acceptFriend, removeFriend } from '@/lib/friends/service';

const bodySchema = z.object({ action: z.literal('accept') });

type Ctx = { params: Promise<{ userId: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const me = await requireUser();
  await enforce(`friend-act:${me.id}`, 60, 60_000);
  bodySchema.parse(await readJson(req));
  await acceptFriend(me.id, (await ctx.params).userId);
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser();
  await enforce(`friend-act:${me.id}`, 60, 60_000);
  await removeFriend(me.id, (await ctx.params).userId);
  return NextResponse.json({ ok: true });
});
