import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { listPapers } from '@/lib/papers/read';
import { paperListQuery } from '@/lib/papers/schemas';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const query = paperListQuery.parse({ tree: new URL(req.url).searchParams.get('tree') ?? undefined });
  return NextResponse.json({ papers: await listPapers(user.id, query.tree) });
});
