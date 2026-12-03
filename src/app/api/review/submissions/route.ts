import { NextResponse } from 'next/server';
import { requireReviewer } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { queueQuery } from '@/lib/proofs/schemas';
import { listReviewQueue } from '@/lib/proofs/service';

export const dynamic = 'force-dynamic';

/** The review queue, for admins and teachers. `?status=PENDING|APPROVED|REJECTED`. */
export const GET = route(async (req: Request) => {
  const reviewer = await requireReviewer();
  const status = queueQuery.parse(new URL(req.url).searchParams.get('status') ?? undefined);
  return NextResponse.json(await listReviewQueue(reviewer.id, status));
});
