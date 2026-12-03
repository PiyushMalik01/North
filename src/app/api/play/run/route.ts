import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readRun } from '@/lib/play/run';

export const dynamic = 'force-dynamic';

/** Today's long session, ticked from rows that already exist. Reading never writes. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`play-run:${user.id}`, 60, 60_000);
  return NextResponse.json(await readRun(user.id));
});
