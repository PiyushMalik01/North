import { NextResponse } from 'next/server';
import { notFound, route } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { collegeIdOf } from '@/lib/broadcasts/service';
import { getSubject } from '@/lib/colleges/library';

export const dynamic = 'force-dynamic';

/** One subject's study links: syllabus, past papers, notes, slides, books and more. */
export const GET = route(
  async (_req: Request, ctx: { params: Promise<{ slug: string; subject: string }> }) => {
    const { slug, subject } = await ctx.params;
    const collegeId = await collegeIdOf(slug);
    const { user } = await requireCollegeRole(collegeId, [
      'STUDENT',
      'CLUB_OWNER',
      'TEACHER',
      'COLLEGE_ADMIN',
    ]);
    await enforce(`college-library:${user.id}`, 60, 60_000);
    if (!/^[a-z0-9-]{1,80}$/.test(subject)) throw notFound();
    const found = await getSubject(collegeId, subject);
    if (!found) throw notFound();
    return NextResponse.json(found);
  }
);
