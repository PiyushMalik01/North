import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { forbidden, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { recruitQuery, searchRecruits } from '@/lib/careers/recruit';

export const dynamic = 'force-dynamic';

/** Recruiter search over learners who opted in. Recruiters and admins only. */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  if (user.role !== 'RECRUITER' && user.role !== 'ADMIN')
    throw forbidden('Recruiter access required');
  await enforce(`recruit:${user.id}`, 30, 60_000);
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(await searchRecruits(recruitQuery.parse(params)));
});
