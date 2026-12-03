import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readLearnerNewsletter } from '@/lib/newsletter/service';

export const dynamic = 'force-dynamic';

/** The skills a learner can follow, which ones they do, and recent issues for those. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`newsletter:${user.id}`, 60, 60_000);
  return NextResponse.json(await readLearnerNewsletter(user.id));
});
