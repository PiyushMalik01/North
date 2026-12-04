import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { bossStartBody } from '@/lib/assessments/schemas';
import { listBosses, startBoss } from '@/lib/assessments/boss';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json({ bosses: await listBosses(user.id) });
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`boss:start:${user.id}`, 10, 60 * 60_000);
  const body = bossStartBody.parse(await readJson(req));
  return NextResponse.json({ attempt: await startBoss(user.id, body.branch) });
});
