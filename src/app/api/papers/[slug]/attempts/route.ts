import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { startAttempt } from '@/lib/papers/attempt';

export const dynamic = 'force-dynamic';

/** Start or resume. Ten new attempts an hour, counted in the service; a resume is free. */
export const POST = route(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const attempt = await startAttempt(user.id, slug);
  return NextResponse.json({ attempt });
});
