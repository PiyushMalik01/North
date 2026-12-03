import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readFeedback, saveFeedback } from '@/lib/lessons/feedback';

export const dynamic = 'force-dynamic';

interface Ctx {
  params: Promise<{ id: string }>;
}

const idSchema = z.string().min(1).max(64);
const bodySchema = z
  .object({ helpful: z.boolean(), reason: z.string().max(200).optional() })
  .strict();

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = idSchema.parse((await ctx.params).id);
  return NextResponse.json({ feedback: await readFeedback(user.id, id) });
});

export const PUT = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`lesson-feedback:${user.id}`, 60, 60_000);
  const id = idSchema.parse((await ctx.params).id);
  const body = bodySchema.parse(await readJson(req));
  return NextResponse.json({ feedback: await saveFeedback(user.id, id, body) });
});
