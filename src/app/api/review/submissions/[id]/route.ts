import { NextResponse } from 'next/server';
import { requireReviewer } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { decisionInput } from '@/lib/quests/schemas';
import { decide, listReviewQueue } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

/**
 * Approve or reject one submission. Approval grants the fixed XP for its
 * category or quest; a rejection must say why. Reviewers cannot decide their
 * own work, and a submission is decided once.
 */
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const reviewer = await requireReviewer();
  enforce(`review:${reviewer.id}`, 120, 60_000);
  const { id } = await ctx.params;
  const input = decisionInput.parse(await readJson(req));
  await decide(reviewer.id, id, input);
  return NextResponse.json(await listReviewQueue(reviewer.id, 'PENDING'));
});
