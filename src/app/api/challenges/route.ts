import { NextResponse } from 'next/server';
import { route, readJson } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { listChallenges } from '@/lib/challenges/read';
import { postChallenge } from '@/lib/challenges/manage';
import { challengeInputSchema, listQuerySchema } from '@/lib/challenges/schemas';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const q = listQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listChallenges(user.id, q));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`challenge-post:${user.id}`, 10, 24 * 60 * 60 * 1000);
  const input = challengeInputSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, challenge: await postChallenge(user.id, input) }, { status: 201 });
});
