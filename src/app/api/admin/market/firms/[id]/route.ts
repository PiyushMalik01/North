import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { conflict, notFound, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { firmSchema, saveFirm } from '@/lib/careers/admin';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Replaces a firm, its role list included. */
export const PUT = route<Ctx>(async (req, ctx) => {
  const admin = await requireAdmin();
  await enforce(`market:${admin.id}`, 60, 60_000);
  const { id } = await ctx.params;
  const input = firmSchema.parse(await readJson(req));
  if (!(await prisma.firm.findUnique({ where: { id }, select: { id: true } })))
    throw notFound('No such firm');
  const clash = await prisma.firm.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (clash && clash.id !== id) throw conflict('A firm with that slug exists');
  await saveFirm(input, id);
  return NextResponse.json({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const { count } = await prisma.firm.deleteMany({ where: { id } });
  if (count === 0) throw notFound('No such firm');
  return NextResponse.json({ ok: true });
});
