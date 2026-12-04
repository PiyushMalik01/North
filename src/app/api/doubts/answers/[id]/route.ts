import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { deleteAnswer, editAnswer } from '@/lib/doubts/answers';
import { answerSchema } from '@/lib/doubts/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { body } = answerSchema.parse(await readJson(req));
  await editAnswer(user, id.slice(0, 64), body);
  return NextResponse.json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await deleteAnswer(user, id.slice(0, 64));
  return NextResponse.json({ ok: true });
});
