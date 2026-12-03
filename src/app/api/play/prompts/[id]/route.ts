import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { answerPrompt, openPrompt } from '@/lib/play/service';

export const dynamic = 'force-dynamic';

// The response itself is checked by the card's own schema once its kind is known.
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('open') }),
  z.object({ action: z.literal('answer'), response: z.unknown() }),
]);

/** Open a card (starts its clock once) or answer it (once). */
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = bodySchema.parse(await readJson(req));
  return NextResponse.json(
    body.action === 'open'
      ? await openPrompt(user.id, id)
      : await answerPrompt(user.id, id, body.response)
  );
});
