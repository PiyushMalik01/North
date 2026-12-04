import { NextResponse } from 'next/server';
import { notFound, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { prisma } from '@/lib/prisma';
import { mentorBoard } from '@/lib/doubts/board';

export const dynamic = 'force-dynamic';

export const GET = route(async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const college = await prisma.college.findUnique({ where: { slug: slug.slice(0, 100) }, select: { id: true } });
  if (!college) throw notFound('College not found');
  return NextResponse.json({ items: await mentorBoard(user, college.id) });
});
