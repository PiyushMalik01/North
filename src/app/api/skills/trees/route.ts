import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { readTrees } from '@/lib/skills/service';

export const dynamic = 'force-dynamic';

const querySchema = z.object({ kind: z.enum(['skill', 'subject']).optional() });

/** The trees of one kind (skill trees unless `?kind=subject`) the caller may read, with their own state on each node. */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const { searchParams } = new URL(req.url);
  const { kind } = querySchema.parse({ kind: searchParams.get('kind') ?? undefined });

  const trees = await readTrees(user.id, kind === 'subject' ? 'SUBJECT' : 'SKILL');
  return NextResponse.json({ ok: true, trees });
});
