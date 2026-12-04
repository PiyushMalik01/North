import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readLifePlan } from '@/lib/planner/lifeService';

export const dynamic = 'force-dynamic';

/** Week, month, half-year and year checkpoints from today to graduation. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`life:${user.id}`, 60, 60_000);
  return NextResponse.json(await readLifePlan(user.id));
});
