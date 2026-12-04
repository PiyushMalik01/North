import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { readPaper } from '@/lib/papers/read';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const solutions = new URL(req.url).searchParams.get('solutions') === '1';
  return NextResponse.json({ paper: await readPaper(user.id, slug, { solutions }) });
});
