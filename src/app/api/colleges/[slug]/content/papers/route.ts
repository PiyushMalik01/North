import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { createPaper, listAdminPapers } from '@/lib/papers/admin';
import { MAX_PAPER_SLUG, paperCreateBody } from '@/lib/papers/schemas';
import { asCollegeExam, namespacedSlug, requireCollegeStaff } from '@/lib/skills/college-staff';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const { college } = await requireCollegeStaff((await ctx.params).slug, false);
  return NextResponse.json({ papers: await listAdminPapers(college.id) });
});

export const POST = route(async (req: Request, ctx: Ctx) => {
  const { user, college } = await requireCollegeStaff((await ctx.params).slug, true);
  const body = paperCreateBody.parse(asCollegeExam(await readJson(req)));
  const slug = namespacedSlug(college.slug, body.slug, MAX_PAPER_SLUG);
  return NextResponse.json({ paper: await createPaper({ ...body, slug }, user.id, college.id) }, { status: 201 });
});
