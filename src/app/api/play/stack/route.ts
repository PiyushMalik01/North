import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { getOrDealStack } from '@/lib/play/service';

export const dynamic = 'force-dynamic';

/** Today's Stack, dealt on the first call of the play day. Takes no body. */
export const POST = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await getOrDealStack(user.id));
});
