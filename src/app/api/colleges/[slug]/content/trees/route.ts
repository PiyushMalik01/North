import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { createCollegeTree, listCollegeTrees, mutateCollegeSkills, parseCollegeOps } from '@/lib/skills/college';
import { collegeTreesBody } from '@/lib/skills/college-schemas';
import { requireCollegeStaff } from '@/lib/skills/college-staff';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

/** The college's own trees, published or not. */
export const GET = route(async (_req: Request, ctx: Ctx) => {
  const { collegeId } = await requireCollegeStaff((await ctx.params).slug, false);
  return NextResponse.json({ trees: await listCollegeTrees(collegeId) });
});

/** Create a tree, or apply a list of changes in order (it stops at the first that fails). */
export const POST = route(async (req: Request, ctx: Ctx) => {
  const { collegeId } = await requireCollegeStaff((await ctx.params).slug, true);
  const body = collegeTreesBody.parse(await readJson(req));
  if ('action' in body) {
    return NextResponse.json({ tree: await createCollegeTree(collegeId, body.tree) }, { status: 201 });
  }
  for (const op of parseCollegeOps(body.ops)) await mutateCollegeSkills(collegeId, op);
  return NextResponse.json({ trees: await listCollegeTrees(collegeId) });
});
