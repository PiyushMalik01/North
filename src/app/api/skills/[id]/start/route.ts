import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readOptionalJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readNode, startNode } from '@/lib/skills/service';
import { readRef, type SkillRouteContext } from '../params';

export const dynamic = 'force-dynamic';

/** Starting a node takes no input. Anything sent is refused, not ignored. */
const bodySchema = z.object({}).strict();

export const POST = route(async (req: Request, ctx: SkillRouteContext) => {
  const user = await requireUser();
  await enforce(`skills:${user.id}`, 120, 60_000);

  const ref = await readRef(req, ctx);
  bodySchema.parse(await readOptionalJson(req));

  const nodeId = await startNode(user.id, ref.id, ref.tree);
  return NextResponse.json({ ok: true, node: await readNode(user.id, nodeId) });
});
