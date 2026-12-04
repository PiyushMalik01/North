import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { startAttempt } from '@/lib/papers/attempt';

export const dynamic = 'force-dynamic';

/** Start or resume. Only a new attempt counts against the hourly limit. */
export const POST = route(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const attempt = await startAttempt(user.id, slug, () => enforce(`papers:start:${user.id}`, 10, 60 * 60_000));
  return NextResponse.json({ attempt });
});
