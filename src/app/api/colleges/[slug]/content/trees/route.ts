import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { createCollegeTree, listCollegeTrees, mutateCollegeSkills, parseCollegeOp } from '@/lib/skills/college';
import { collegeTreeCreateBody } from '@/lib/skills/college-schemas';
import { requireCollegeStaff } from '@/lib/skills/college-staff';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

/** The college's own trees, published or not. */
export const GET = route(async (_req: Request, ctx: Ctx) => {
  const { college } = await requireCollegeStaff((await ctx.params).slug, false);
  return NextResponse.json({ trees: await listCollegeTrees(college.id) });
});

/** Create a tree (`{ action: 'create', tree }`) or make one change (`{ op, ... }`). */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const { college } = await requireCollegeStaff((await ctx.params).slug, true);
  const raw = await readJson(req);
  if (typeof raw === 'object' && raw !== null && 'op' in raw && typeof raw.op === 'string') {
    await mutateCollegeSkills(college.id, parseCollegeOp(raw as { op: string }));
    return NextResponse.json({ trees: await listCollegeTrees(college.id) });
  }
  const body = collegeTreeCreateBody.parse(raw);
  return NextResponse.json({ tree: await createCollegeTree(college, body.tree) }, { status: 201 });
});
