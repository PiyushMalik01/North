import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { collegeIdOf } from '@/lib/broadcasts/service';
import { cohortSummary } from '@/lib/colleges/analytics';
import { placementSummary } from '@/lib/colleges/placements';

export const dynamic = 'force-dynamic';

/**
 * The placement cell's dashboard. Cohort numbers are for the college's admins
 * and teachers (and platform admins); placement records are the college's
 * published aggregates, so every verified member may see them.
 */
export const GET = route(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const collegeId = await collegeIdOf((await ctx.params).slug);
  const { user, member } = await requireCollegeRole(collegeId, ['STUDENT', 'CLUB_OWNER', 'TEACHER', 'COLLEGE_ADMIN']);
  await enforce(`college-analytics:${user.id}`, 30, 60_000);
  const staff = user.role === 'ADMIN' || member?.role === 'COLLEGE_ADMIN' || member?.role === 'TEACHER';
  const [cohort, placements] = await Promise.all([staff ? cohortSummary(collegeId) : null, placementSummary(collegeId)]);
  return NextResponse.json({ staff, cohort, placements });
});
