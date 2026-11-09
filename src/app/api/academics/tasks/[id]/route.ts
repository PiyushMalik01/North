import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { taskPatch } from '@/lib/academics/schemas';
import { updateTask, deleteTask, loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** One of the caller's own deadlines. Another student's id is a 404. */
export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const { id } = await ctx.params;
  const input = taskPatch.parse(await readJson(req));
  await updateTask(user.id, id, input);
  return NextResponse.json(await loadSnapshot(user.id));
});

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const { id } = await ctx.params;
  await deleteTask(user.id, id);
  return NextResponse.json(await loadSnapshot(user.id));
});
