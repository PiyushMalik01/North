import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { conflict, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { firmSchema, saveFirm } from '@/lib/careers/admin';

export const dynamic = 'force-dynamic';

/** Adds a firm. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`market:${admin.id}`, 60, 60_000);
  const input = firmSchema.parse(await readJson(req));
  if (await prisma.firm.findUnique({ where: { slug: input.slug }, select: { id: true } })) {
    throw conflict('A firm with that slug exists');
  }
  const firm = await saveFirm(input);
  return NextResponse.json({ id: firm.id }, { status: 201 });
});
