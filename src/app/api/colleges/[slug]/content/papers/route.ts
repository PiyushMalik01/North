import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { createPaper, listAdminPapers } from '@/lib/papers/admin';
import { paperCreateBody } from '@/lib/papers/schemas';
import { asCollegeExam, requireCollegeStaff } from '@/lib/skills/college-staff';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const { collegeId } = await requireCollegeStaff((await ctx.params).slug, false);
  return NextResponse.json({ papers: await listAdminPapers(collegeId) });
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const { user, collegeId } = await requireCollegeStaff((await ctx.params).slug, true);
  const body = paperCreateBody.parse(asCollegeExam(await readJson(req)));
  return NextResponse.json({ paper: await createPaper(body, user.id, collegeId) }, { status: 201 });
});
