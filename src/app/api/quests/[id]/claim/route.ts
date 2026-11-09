import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { claimQuest, listQuests } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

/**
 * Claim an AUTO quest. There is no body: the server re-counts the evidence and
 * decides the reward, and a quest can be claimed once per period.
 */
export const POST = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  enforce(`quest-claim:${user.id}`, 30, 60_000);
  const { id } = await ctx.params;
  await claimQuest(user.id, id);
  return NextResponse.json(await listQuests(user.id));
});
