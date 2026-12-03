import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { notFound, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readProgress } from '@/lib/progress/service';
import { claimQuest } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

interface Ctx {
  params: Promise<{ key: string }>;
}

/** No body: the reward is the quest's own, read on the server. */
export const POST = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`quests:${user.id}`, 60, 60_000);
  const { key } = await ctx.params;

  if (!/^[a-z0-9-]{1,64}$/.test(key)) throw notFound('Quest not found');

  const reward = await claimQuest(user.id, key);
  return NextResponse.json({ ok: true, reward, progress: await readProgress(user.id) });
});
