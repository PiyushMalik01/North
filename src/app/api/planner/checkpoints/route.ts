import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { HttpError, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { MAX_CHECKPOINTS, normalisePeriod, readLifePlan } from '@/lib/planner/lifeService';

export const dynamic = 'force-dynamic';

const body = z
  .object({
    horizon: z.enum(['WEEK', 'MONTH', 'HALF_YEAR', 'YEAR']),
    /** Any day inside the period; the server stores the period's first day. */
    day: z.iso.date(),
    title: z.string().trim().min(1).max(140),
  })
  .strict();

/** Adds a checkpoint of the learner's own to their life planner. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`checkpoint:${user.id}`, 30, 60_000);
  const input = body.parse(await readJson(req));
  const count = await prisma.lifeCheckpoint.count({ where: { userId: user.id } });
  if (count >= MAX_CHECKPOINTS)
    throw new HttpError(400, `You can keep up to ${MAX_CHECKPOINTS} checkpoints`);
  await prisma.lifeCheckpoint.create({
    data: {
      userId: user.id,
      horizon: input.horizon,
      periodStart: normalisePeriod(input.horizon, input.day),
      title: input.title,
    },
  });
  return NextResponse.json(await readLifePlan(user.id), { status: 201 });
});
