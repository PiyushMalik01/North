import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readAttempt, saveAnswers, selfMark, submitAttempt } from '@/lib/papers/attempt';
import { attemptBody } from '@/lib/papers/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return NextResponse.json({ attempt: await readAttempt(user.id, id) });
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = attemptBody.parse(await readJson(req));
  if (body.action === 'save') {
    await enforce(`papers:save:${user.id}`, 30, 60_000);
    return NextResponse.json({ saved: await saveAnswers(user.id, id, body.answers) });
  }
  await enforce(`papers:${body.action}:${user.id}`, 30, 60_000);
  const attempt =
    body.action === 'submit'
      ? await submitAttempt(user.id, id, body.answers)
      : await selfMark(user.id, id, body.marks);
  return NextResponse.json({ attempt });
});
