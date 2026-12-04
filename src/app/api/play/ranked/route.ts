import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readRanked, startRanked } from '@/lib/play/ranked';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ predicted: z.number().int().min(0).max(100) }).strict();

/** This week's Ranked Set, and the tiers of friends who finished one this season. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await readRanked(user.id));
});

/** Call your shot and start this week's set. Asking again returns the same set. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const { predicted } = bodySchema.parse(await readJson(req));
  await enforce(`play-ranked:${user.id}`, 20, 10 * 60_000);
  return NextResponse.json(await startRanked(user.id, predicted));
});
