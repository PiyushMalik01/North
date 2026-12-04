import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { answer } from '@/lib/doubts/answers';
import { answerSchema, parseId } from '@/lib/doubts/schemas';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { body } = answerSchema.parse(await readJson(req));
  await enforce(`doubt-answer:${user.id}`, 60, 24 * 60 * 60 * 1000);
  return NextResponse.json({ ok: true, id: (await answer(user, parseId(id), body)).id }, { status: 201 });
});
