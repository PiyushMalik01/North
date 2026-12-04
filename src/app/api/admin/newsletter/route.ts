import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { createIssue, readIssuesAdmin } from '@/lib/newsletter/service';
import { issueSchema } from '@/lib/newsletter/types';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json(await readIssuesAdmin());
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const body = issueSchema.parse(await readJson(req));
  return NextResponse.json(await createIssue(admin.id, body), { status: 201 });
});
