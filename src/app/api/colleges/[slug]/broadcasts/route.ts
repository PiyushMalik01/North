import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { collegeIdOf, createBroadcast, listBroadcasts } from '@/lib/broadcasts/service';
import { broadcastSchema, listQuery } from '@/lib/broadcasts/schemas';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = await collegeIdOf((await ctx.params).slug);
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listBroadcasts(user, id, q.cursor));
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = await collegeIdOf((await ctx.params).slug);
  const input = broadcastSchema.parse(await readJson(req));
  await enforce(`broadcast:${user.id}`, 10, 24 * 60 * 60 * 1000);
  return NextResponse.json({ ok: true, id: await createBroadcast(user, id, input) }, { status: 201 });
});
