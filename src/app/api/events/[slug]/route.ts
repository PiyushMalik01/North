import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { getEvent } from '@/lib/events/read';
import { updateEventSchema } from '@/lib/events/schemas';
import { deleteEvent, updateEvent } from '@/lib/events/write';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  return NextResponse.json({ event: await getEvent(user.id, slug, user.role === 'ADMIN') });
});

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const input = updateEventSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, event: await updateEvent(user, slug, input) });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  await deleteEvent(user, slug);
  return NextResponse.json({ ok: true });
});
