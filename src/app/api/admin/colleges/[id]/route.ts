import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { addDomain, decideCollege, removeDomain } from '@/lib/colleges/catalog';
import { adminPatchSchema } from '@/lib/colleges/schemas';

export const dynamic = 'force-dynamic';

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = adminPatchSchema.parse(await readJson(req));
  if (body.action === 'decide') return NextResponse.json({ ok: true, college: await decideCollege(admin.id, id, body.status) });
  if (body.action === 'addDomain') return NextResponse.json({ ok: true, ...(await addDomain(id, body.domain)) });
  return NextResponse.json({ ok: true, ...(await removeDomain(id, body.domain)) });
});
