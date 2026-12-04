import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { readMisses } from '@/lib/assessments/sprint';

export const dynamic = 'force-dynamic';

export const GET = route(async (_req: Request, ctx: { params: Promise<{ attemptId: string }> }) => {
  const user = await requireUser();
  const { attemptId } = await ctx.params;
  return NextResponse.json(await readMisses(user.id, attemptId));
});
