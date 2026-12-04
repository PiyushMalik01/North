import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { notFound, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readLifePlan } from '@/lib/planner/lifeService';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const body = z
  .object({ done: z.boolean().optional(), title: z.string().trim().min(1).max(140).optional() })
  .strict()
  .refine((b) => b.done !== undefined || b.title !== undefined, { message: 'Nothing to change' });

/** Ticks or renames one of the learner's own checkpoints. */
export const PATCH = route<Ctx>(async (req, ctx) => {
  const user = await requireUser();
  await enforce(`checkpoint:${user.id}`, 30, 60_000);
  const { id } = await ctx.params;
  const patch = body.parse(await readJson(req));
  const { count } = await prisma.lifeCheckpoint.updateMany({
    where: { id, userId: user.id },
    data: patch,
  });
  if (count === 0) throw notFound('No such checkpoint');
  return NextResponse.json(await readLifePlan(user.id));
});

/** Deletes one of the learner's own checkpoints. */
export const DELETE = route<Ctx>(async (_req, ctx) => {
  const user = await requireUser();
  await enforce(`checkpoint:${user.id}`, 30, 60_000);
  const { id } = await ctx.params;
  const { count } = await prisma.lifeCheckpoint.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) throw notFound('No such checkpoint');
  return NextResponse.json(await readLifePlan(user.id));
});
