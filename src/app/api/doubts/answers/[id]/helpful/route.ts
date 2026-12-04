import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { markHelpful } from '@/lib/doubts/answers';

import { parseId } from '@/lib/doubts/schemas';

export const dynamic = 'force-dynamic';

export const POST = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await markHelpful(user.id, parseId(id));
  return NextResponse.json({ ok: true });
});
