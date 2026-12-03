import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { notFound, route } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

/** Withdraws an announcement from every inbox. */
export const DELETE = route<{ params: Promise<{ id: string }> }>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const { count } = await prisma.announcement.deleteMany({ where: { id } });
  if (count === 0) throw notFound('No such announcement');
  return NextResponse.json({ ok: true });
});
