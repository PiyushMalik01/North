import { NextResponse } from 'next/server';
import { notFound, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { requestJoin } from '@/lib/colleges/membership';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

/** Ask to join an approved college. ACTIVE at once when a linked Google account proves the domain. */
export const POST = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`college-join:${user.id}`, 10, 24 * 60 * 60 * 1000);
  const { slug } = await ctx.params;
  const college = await prisma.college.findUnique({ where: { slug: slug.slice(0, 100) }, select: { id: true } });
  if (!college) throw notFound('College not found');
  const member = await requestJoin(user.id, college.id);
  return NextResponse.json({ ok: true, status: member.status, role: member.role }, { status: 201 });
});
