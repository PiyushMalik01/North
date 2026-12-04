import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HttpError, badRequest, readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { graderEnabled } from '@/lib/grader/enabled';
import { LANGUAGE_IDS } from '@/lib/grader/languages';
import { runOnce } from '@/lib/grader/piston';
import { RunnerError } from '@/lib/grader/types';

export const dynamic = 'force-dynamic';

const body = z.strictObject({
  language: z.enum(LANGUAGE_IDS),
  source: z.string().min(1).max(20_000),
  stdin: z.string().max(10_000).default(''),
});

/**
 * dive: run the learner's program once in the code runner with their own
 * input. Ungraded, never stored; the code runs in Piston, never in this
 * process or the learner's browser.
 */
export const POST = route(async (request: Request) => {
  const user = await requireUser();
  await enforce(`dive-run:${user.id}`, 20, 60_000);
  if (!graderEnabled())
    throw new HttpError(503, 'The code runner is switched off on this deployment.');
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success)
    throw badRequest('language, source (up to 20,000 characters) and stdin are required');
  const { language, source, stdin } = parsed.data;
  try {
    return NextResponse.json(await runOnce(source, language, stdin));
  } catch (err) {
    if (!(err instanceof RunnerError)) throw err;
    console.error('[dive] the code runner failed', err);
    throw new HttpError(503, 'The code runner is unavailable right now. Try again in a moment.');
  }
});
