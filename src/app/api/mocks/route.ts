import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { mockListQuery, mockStartBody } from '@/lib/assessments/schemas';
import { listMocks } from '@/lib/assessments/mock-list';
import { startMock } from '@/lib/assessments/mock';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const query = mockListQuery.parse({
    tree: new URL(req.url).searchParams.get('tree') ?? undefined,
  });
  return NextResponse.json(await listMocks(user.id, query.tree));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`mocks:start:${user.id}`, 10, 60 * 60_000);
  const body = mockStartBody.parse(await readJson(req));
  return NextResponse.json({ attempt: await startMock(user.id, body) });
});
