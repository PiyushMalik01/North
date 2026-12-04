import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { driftFor } from '@/lib/drift/feed';

export const dynamic = 'force-dynamic';

/** The signed-in learner's drift feed, built from North's own data. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`drift:${user.id}`, 30, 60_000);
  return NextResponse.json({ items: await driftFor(user.id) });
});
