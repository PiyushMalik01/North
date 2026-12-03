import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { listQuests } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

/** Every quest with the caller's progress, computed from what they actually did. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json({ ok: true, quests: await listQuests(user.id) });
});
