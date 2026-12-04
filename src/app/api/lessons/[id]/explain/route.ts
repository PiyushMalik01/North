import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { isAIConnected } from '@/lib/ai/openai-client';
import { EXPLAIN_MAX_TEXT, EXPLAIN_MAX_VOICE, EXPLAIN_MIN_TEXT, EXPLAIN_MIN_VOICE, submitExplanation } from '@/lib/lessons/practice';

export const dynamic = 'force-dynamic';

interface Ctx {
  params: Promise<{ id: string }>;
}

const idSchema = z.string().min(1).max(64);
const bodySchema = z
  .object({
    text: z.string().trim().min(1),
    gotIt: z.boolean(),
    via: z.enum(['voice', 'text']).default('text'),
  })
  .strict()
  .superRefine((b, ctx) => {
    const [min, max] =
      b.via === 'voice' ? [EXPLAIN_MIN_VOICE, EXPLAIN_MAX_VOICE] : [EXPLAIN_MIN_TEXT, EXPLAIN_MAX_TEXT];
    if (b.text.length < min || b.text.length > max) {
      ctx.addIssue({ code: 'custom', path: ['text'], message: `text must be ${min} to ${max} characters` });
    }
  });

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`lesson-explain:${user.id}`, 60, 60_000);
  const id = idSchema.parse((await ctx.params).id);
  const body = bodySchema.parse(await readJson(req));
  // Before any write, so a 429 never burns the one AI try. Only posts that can be marked count.
  if (!body.gotIt && (await isAIConnected())) await enforce(`lesson-explain-ai:${user.id}`, 10, 60_000);
  return NextResponse.json(await submitExplanation(user.id, id, body));
});
