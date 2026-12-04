import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { deletePaper, readAdminPaper, updatePaper } from '@/lib/papers/admin';
import { paperUpdateBody } from '@/lib/papers/schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  return NextResponse.json({ paper: await readAdminPaper(id, undefined) });
});

export const PUT = route(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  await enforce(`admin-papers:${admin.id}`, 60, 60_000);
  const { id } = await ctx.params;
  const body = paperUpdateBody.parse(await readJson(req));
  return NextResponse.json({ paper: await updatePaper(id, body, undefined) });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  await enforce(`admin-papers:${admin.id}`, 60, 60_000);
  const { id } = await ctx.params;
  await deletePaper(id, undefined);
  return NextResponse.json({ ok: true });
});
