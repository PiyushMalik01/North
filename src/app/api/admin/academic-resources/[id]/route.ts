import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { resourceInput } from '@/lib/academics/schemas';
import { deleteResource, listResources, updateResource } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = resourceInput.parse(await readJson(req));
  await updateResource(id, input);
  return NextResponse.json(await listResources());
});

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  await deleteResource(id);
  return NextResponse.json(await listResources());
});
