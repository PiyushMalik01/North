import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { readNode } from '@/lib/skills/service';
import { readRef, type SkillRouteContext } from './params';

export const dynamic = 'force-dynamic';

/** One node: its lessons, exercise, neighbours, and the caller's state on it. */
export const GET = route(async (req: Request, ctx: SkillRouteContext) => {
  const user = await requireUser();
  const ref = await readRef(req, ctx);
  return NextResponse.json({ ok: true, node: await readNode(user.id, ref.id, ref.tree) });
});
