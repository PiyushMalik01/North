import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { listQuests } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

/**
 * Active quests with progress measured by the server. AUTO quests count
 * events the server recorded; EVIDENCE quests show the latest submission.
 */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await listQuests(user.id));
});
