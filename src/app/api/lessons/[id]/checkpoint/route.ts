import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readCheckpointAnswer, submitCheckpoint } from '@/lib/lessons/practice';

export const dynamic = 'force-dynamic';

interface Ctx {
  params: Promise<{ id: string }>;
}

const idSchema = z.string().min(1).max(64);
const bodySchema = z.object({ choice: z.number().int().min(0).max(9) }).strict();

/** The caller's stored first answer, or null. */
export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = idSchema.parse((await ctx.params).id);
  return NextResponse.json({ answer: await readCheckpointAnswer(user.id, id) });
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`lesson-checkpoint:${user.id}`, 60, 60_000);
  const id = idSchema.parse((await ctx.params).id);
  const { choice } = bodySchema.parse(await readJson(req));
  return NextResponse.json(await submitCheckpoint(user.id, id, choice));
});
