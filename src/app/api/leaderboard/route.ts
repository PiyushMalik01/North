import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { METRICS, RANGES, SCOPES, readBoard, type BoardResponse } from '@/lib/progress/boards';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  scope: z.enum(SCOPES).default('friends'),
  metric: z.enum(METRICS).default('mastery'),
  range: z.enum(RANGES).default('week'),
});

/** A board for the signed-in learner: friends, college or everyone who opted in. */
export const GET = route(async (req: Request) => {
  const viewer = await requireUser();
  const query = querySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  // A board aggregates a whole scope, so it is metered per learner.
  await enforce(`leaderboard:${viewer.id}`, 60, 60_000);
  return NextResponse.json<BoardResponse>(await readBoard(viewer.id, query));
});
