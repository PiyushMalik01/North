import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { resourceInput } from '@/lib/academics/schemas';
import { createResource, listResources } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** Admin: past papers and mock papers, matched to students by subject code. */
export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json(await listResources());
});

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const input = resourceInput.parse(await readJson(req));
  await createResource(input);
  return NextResponse.json(await listResources(), { status: 201 });
});
