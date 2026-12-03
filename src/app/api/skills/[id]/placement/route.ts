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
 * shortcut: a token replayed inside its 15 minutes is bounded only by the
 * start limit and by the fact that a second submit of the same token can only
 * overwrite the score with one for the same questions; upgrade to a stored
 * attempt row if placement ever pays anything.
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
