import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readProgress } from '@/lib/progress/service';
import { readNode, setLesson } from '@/lib/skills/service';
import { readRef, type SkillRouteContext } from '../params';

export const dynamic = 'force-dynamic';

/**
 * The caller names the lesson and the state it should be in. There is no XP
 * field: the amount is a constant on the server.
 */
const bodySchema = z.object({ contentId: z.string().min(1).max(64), done: z.boolean() }).strict();

export const POST = route(async (req: Request, ctx: SkillRouteContext) => {
  const user = await requireUser();
  await enforce(`skills:${user.id}`, 120, 60_000);

  const ref = await readRef(req, ctx);
  const body = bodySchema.parse(await readJson(req));

  const nodeId = await setLesson(user.id, ref.id, body.contentId, body.done, ref.tree);
  const [node, progress] = await Promise.all([readNode(user.id, nodeId), readProgress(user.id)]);
  return NextResponse.json({ ok: true, node, progress });
});
