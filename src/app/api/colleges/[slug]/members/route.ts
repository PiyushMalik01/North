import { NextResponse } from 'next/server';
import { notFound, readJson, route } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { approveMember, listMembers, removeMember, setMemberRole } from '@/lib/colleges/membership-admin';
import { memberActionSchema, memberStatusQuery } from '@/lib/colleges/membership-schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

async function collegeId(ctx: Ctx): Promise<string> {
  const { slug } = await ctx.params;
  const college = await prisma.college.findUnique({ where: { slug: slug.slice(0, 100) }, select: { id: true } });
  if (!college) throw notFound('College not found');
  return college.id;
}

/** Members of the college, for its admins. Names only, never emails. */
export const GET = route(async (req: Request, ctx: Ctx) => {
  const id = await collegeId(ctx);
  await requireCollegeRole(id, ['COLLEGE_ADMIN']);
  const status = memberStatusQuery.parse(new URL(req.url).searchParams.get('status') ?? undefined);
  const rows = await listMembers(id, status);
  return NextResponse.json({
    items: rows.map(({ user, ...m }) => ({ ...m, name: user.name ?? '(no name)', image: user.image })),
  });
});

/** Approve, remove, or change the role of a member. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const id = await collegeId(ctx);
  const { user } = await requireCollegeRole(id, ['COLLEGE_ADMIN']);
  const body = memberActionSchema.parse(await readJson(req));
  await enforce(`college-members:${user.id}`, 300, 60 * 60 * 1000);
  if (body.action === 'approve') await approveMember(user.id, id, body.userId);
  else if (body.action === 'remove') await removeMember(user.id, id, body.userId);
  else await setMemberRole(user.id, id, body.userId, body.role);
  return NextResponse.json({ ok: true });
});
