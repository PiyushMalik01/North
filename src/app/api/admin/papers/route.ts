import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { createPaper, listAdminPapers } from '@/lib/papers/admin';
import { paperCreateBody } from '@/lib/papers/schemas';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json({ papers: await listAdminPapers(undefined) });
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`admin-papers:${admin.id}`, 60, 60_000);
  const body = paperCreateBody.parse(await readJson(req));
  return NextResponse.json({ paper: await createPaper(body, admin.id, undefined) }, { status: 201 });
});
