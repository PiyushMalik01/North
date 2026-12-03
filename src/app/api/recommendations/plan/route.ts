import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { loadPlan } from '@/lib/recommend/service';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await loadPlan(user.id));
});
