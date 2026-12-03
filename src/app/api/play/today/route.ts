import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { readToday } from '@/lib/play/service';

export const dynamic = 'force-dynamic';

/** The play home. Reading never deals a Stack. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await readToday(user.id));
});
