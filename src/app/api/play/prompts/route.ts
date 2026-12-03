import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { issuePrompt } from '@/lib/play/service';
import { PLAY_KINDS } from '@/lib/play/types';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  kind: z.enum(PLAY_KINDS),
  skill: z.string().trim().min(1).max(64).optional(),
});

/** One free-play card of a registered kind. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const body = bodySchema.parse(await readJson(req));
  await enforce(`play-issue:${user.id}`, 30, 10 * 60_000);
  return NextResponse.json(await issuePrompt(user.id, body.kind, body.skill));
});
