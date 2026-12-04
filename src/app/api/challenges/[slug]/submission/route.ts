import { NextResponse } from 'next/server';
import { route, readJson } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { submit } from '@/lib/challenges/entries';
import { submissionInputSchema } from '@/lib/challenges/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

/** Enter, or replace your entry while the challenge is open. */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`challenge-submit:${user.id}`, 20, 24 * 60 * 60 * 1000);
  const input = submissionInputSchema.parse(await readJson(req));
  const { slug } = await ctx.params;
  return NextResponse.json({ ok: true, submission: await submit(user.id, slug.slice(0, 100), input) });
});
