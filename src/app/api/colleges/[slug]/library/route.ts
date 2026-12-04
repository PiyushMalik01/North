import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { collegeIdOf } from '@/lib/broadcasts/service';
import { listSubjects } from '@/lib/colleges/library';

export const dynamic = 'force-dynamic';

/** The college's subjects and how much study material each has. For verified members. */
export const GET = route(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const collegeId = await collegeIdOf((await ctx.params).slug);
  const { user } = await requireCollegeRole(collegeId, [
    'STUDENT',
    'CLUB_OWNER',
    'TEACHER',
    'COLLEGE_ADMIN',
  ]);
  await enforce(`college-library:${user.id}`, 60, 60_000);
  return NextResponse.json({ subjects: await listSubjects(collegeId) });
});
