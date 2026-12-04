import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { proofOfWork } from '@/lib/challenges/read';
import { proofsQuerySchema } from '@/lib/challenges/schemas';

export const dynamic = 'force-dynamic';

/** Accepted work of one user (default: the caller). Public by design, so any signed-in user may ask. */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const q = proofsQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json({ proofs: await proofOfWork(q.userId ?? user.id, user.id) });
});
