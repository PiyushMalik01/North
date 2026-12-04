import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { friendTargetSchema } from '@/lib/friends/schemas';
import { endDuo, inviteDuo } from '@/lib/friends/duo';

type Ctx = { params: Promise<{ userId: string }> };

/** Invite a friend to a duo streak, or accept their invite. */
export const POST = route(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser();
  await enforce(`friend-act:${me.id}`, 60, 60_000);
  const { userId } = friendTargetSchema.parse(await ctx.params);
  return NextResponse.json({ state: await inviteDuo(me.id, userId) });
});

/** Decline an invite, cancel mine, or end the streak. */
export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser();
  await enforce(`friend-act:${me.id}`, 60, 60_000);
  const { userId } = friendTargetSchema.parse(await ctx.params);
  await endDuo(me.id, userId);
  return NextResponse.json({ ok: true });
});
