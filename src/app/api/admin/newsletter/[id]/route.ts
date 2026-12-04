import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { deleteIssue, updateIssue } from '@/lib/newsletter/service';
import { issueSchema } from '@/lib/newsletter/types';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Drafts only: a sent issue is a record of what learners received. */
export const PUT = route(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  return NextResponse.json(await updateIssue(id, issueSchema.parse(await readJson(req))));
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  await deleteIssue(id);
  return new NextResponse(null, { status: 204 });
});
