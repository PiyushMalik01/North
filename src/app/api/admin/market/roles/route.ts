import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { conflict, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { readMarketAdmin, roleSchema, saveRole } from '@/lib/careers/admin';

export const dynamic = 'force-dynamic';

/** The whole careers dataset for the admin screen: roles, firms and the skills to map. */
export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json(await readMarketAdmin());
});

/** Adds a role. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`market:${admin.id}`, 60, 60_000);
  const input = roleSchema.parse(await readJson(req));
  if (await prisma.marketRole.findUnique({ where: { slug: input.slug }, select: { id: true } })) {
    throw conflict('A role with that slug exists');
  }
  const role = await saveRole(input);
  return NextResponse.json({ id: role.id }, { status: 201 });
});
