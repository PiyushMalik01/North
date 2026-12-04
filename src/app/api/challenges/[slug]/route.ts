import { NextResponse } from 'next/server';
import { route, readJson } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { getChallenge } from '@/lib/challenges/read';
import { deleteChallenge, updateChallenge } from '@/lib/challenges/manage';
import { challengePatchSchema } from '@/lib/challenges/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };
const slugOf = async (ctx: Ctx) => (await ctx.params).slug.slice(0, 100);

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  return NextResponse.json(await getChallenge(user.id, await slugOf(ctx)));
});

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const patch = challengePatchSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, challenge: await updateChallenge(user.id, await slugOf(ctx), patch) });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await deleteChallenge(user.id, await slugOf(ctx));
  return NextResponse.json({ ok: true });
});
