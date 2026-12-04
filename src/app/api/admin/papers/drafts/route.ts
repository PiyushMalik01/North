import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { generateDrafts } from '@/lib/papers/drafts';
import { listDrafts } from '@/lib/papers/draft-queue';
import { generateBody, listQuery } from '@/lib/papers/draft-schemas';

export const dynamic = 'force-dynamic';

/** Ask the AI for practice questions from a paper. They wait in the review queue. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const body = generateBody.parse(await readJson(req));
  await enforce(`papers:draft:${admin.id}`, 5, 60_000);
  const { paperId, ...opts } = body;
  return NextResponse.json(await generateDrafts(admin.id, paperId, opts), { status: 201 });
});

export const GET = route(async (req: Request) => {
  await requireAdmin();
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(await listDrafts(listQuery.parse(params)));
});
