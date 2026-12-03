import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { PLACEMENT_QUESTIONS, startPlacement, submitPlacement } from '@/lib/skills/known';
import { readRef, type SkillRouteContext } from '../params';

export const dynamic = 'force-dynamic';

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }).strict(),
  z
    .object({
      action: z.literal('submit'),
      token: z.string().min(1).max(2000),
      answers: z
        .array(z.number().int().min(0).max(20).nullable())
        .length(PLACEMENT_QUESTIONS),
    })
    .strict(),
]);

/**
 * Start or submit a placement check. The 3-starts-per-day limit lives in
 * `startPlacement`. The reply carries prompts and options, or a score: never
 * an answer.
 *
 * shortcut: one hand-in per token is enforced with a rate-limit window, not a
 * stored attempt, so it is only as durable as that window (the token lifetime)
 * and the 3-hand-ins-per-day limit in `submitPlacement`; a miss returns no
 * score. Upgrade to a stored attempt row if placement ever pays anything.
 */
export const POST = route(async (req: Request, ctx: SkillRouteContext) => {
  const user = await requireUser();
  await enforce(`skills:${user.id}`, 120, 60_000);

  const ref = await readRef(req, ctx);
  const body = bodySchema.parse(await readJson(req));

  if (body.action === 'start') {
    return NextResponse.json({ ok: true, ...(await startPlacement(user.id, ref.id, ref.tree)) });
  }
  const result = await submitPlacement(user.id, ref.id, body.token, body.answers, ref.tree);
  return NextResponse.json({ ok: true, ...result });
});
