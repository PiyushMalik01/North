import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { deletePaper, readAdminPaper, updatePaper } from '@/lib/papers/admin';
import { paperUpdateBody } from '@/lib/papers/schemas';
import { asCollegeExam, requireCollegeStaff } from '@/lib/skills/college-staff';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string; id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const { slug, id } = await ctx.params;
  const { college } = await requireCollegeStaff(slug, false);
  return NextResponse.json({ paper: await readAdminPaper(id, college.id) });
});

export const PUT = route(async (req: Request, ctx: Ctx) => {
  const { slug, id } = await ctx.params;
  const { college } = await requireCollegeStaff(slug, true);
  const body = paperUpdateBody.parse(asCollegeExam(await readJson(req)));
  return NextResponse.json({ paper: await updatePaper(id, body, college.id) });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const { slug, id } = await ctx.params;
  const { college } = await requireCollegeStaff(slug, true);
  await deletePaper(id, college.id);
  return NextResponse.json({ ok: true });
});
