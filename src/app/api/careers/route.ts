import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readCareers } from '@/lib/careers/service';

export const dynamic = 'force-dynamic';

/** Curated roles with the caller's match, skill demand and firms. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`careers:${user.id}`, 60, 60_000);
  return NextResponse.json(await readCareers(user.id));
});
