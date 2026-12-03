import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readSpeedBoard } from '@/lib/play/speedboard';

export const dynamic = 'force-dynamic';

/** The week's One-Shot results among the learner and their accepted friends. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`play-speedboard:${user.id}`, 60, 10 * 60_000);
  return NextResponse.json({ rows: await readSpeedBoard(user.id) });
});
