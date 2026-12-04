import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { sprintQuery, sprintStartBody } from '@/lib/assessments/schemas';
import { readSprint, startSprint } from '@/lib/assessments/sprint';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const query = sprintQuery.parse({ tree: new URL(req.url).searchParams.get('tree') ?? undefined });
  return NextResponse.json(await readSprint(user.id, query.tree));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`sprint:start:${user.id}`, 10, 60 * 60_000);
  const body = sprintStartBody.parse(await readJson(req));
  return NextResponse.json({ attempt: await startSprint(user.id, body.treeSlug) });
});
