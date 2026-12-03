import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readDailyBug } from '@/lib/play/dailybug';

export const dynamic = 'force-dynamic';

/** Today's bug for this learner: it makes the day's puzzle and the learner's one card on first read. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`play-dailybug:${user.id}`, 60, 10 * 60_000);
  return NextResponse.json(await readDailyBug(user.id));
});
