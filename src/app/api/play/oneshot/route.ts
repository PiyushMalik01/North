import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { guessOneShot, readOneShot } from '@/lib/play/oneshot';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ guess: z.string().trim().min(1).max(80), number: z.number().int().positive() });

/** Today's puzzle. Reading never writes an attempt. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await readOneShot(user.id));
});

/** One guess. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const body = bodySchema.parse(await readJson(req));
  await enforce(`play-oneshot:${user.id}`, 20, 10 * 60_000);
  return NextResponse.json(await guessOneShot(user.id, body.guess, body.number));
});
