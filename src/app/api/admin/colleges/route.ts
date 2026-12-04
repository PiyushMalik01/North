import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { createCollege, listForAdmin } from '@/lib/colleges/catalog';
import { collegeInputSchema, collegeStatusSchema } from '@/lib/colleges/schemas';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await requireAdmin();
  const params = new URL(req.url).searchParams;
  const raw = params.get('status');
  const status = raw ? collegeStatusSchema.parse(raw) : undefined;
  const cursor = params.get('cursor')?.slice(0, 64) || null;
  return NextResponse.json(await listForAdmin(status, cursor));
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const input = collegeInputSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, college: await createCollege(admin.id, input) }, { status: 201 });
});
