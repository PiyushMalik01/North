import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { submitInput } from '@/lib/quests/schemas';
import { listMySubmissions, submitProof } from '@/lib/quests/service';

export const dynamic = 'force-dynamic';

/** The caller's own submissions, newest first. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await listMySubmissions(user.id));
});

/**
 * Submit proof for review: an EVIDENCE quest, a shipped project, an open-source
 * contribution, GSSoC, or a hackathon win. Nothing is granted until a reviewer
 * approves it.
 */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  enforce(`submit:${user.id}`, 10, 24 * 60 * 60_000);
  const input = submitInput.parse(await readJson(req));
  const created = await submitProof(user.id, input);
  return NextResponse.json(created, { status: 201 });
});
