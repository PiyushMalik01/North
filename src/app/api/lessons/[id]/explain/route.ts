import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { submitExplanation } from '@/lib/lessons/practice';

export const dynamic = 'force-dynamic';

interface Ctx {
  params: Promise<{ id: string }>;
}

const idSchema = z.string().min(1).max(64);
const bodySchema = z
  .object({ text: z.string().trim().min(1).max(200), gotIt: z.boolean() })
  .strict();

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`lesson-explain:${user.id}`, 60, 60_000);
  await enforce(`lesson-explain-ai:${user.id}`, 10, 60_000);
  const id = idSchema.parse((await ctx.params).id);
  const body = bodySchema.parse(await readJson(req));
  return NextResponse.json(await submitExplanation(user.id, id, body));
});
