import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { semesterPatch } from '@/lib/academics/schemas';
import { deleteSemester, loadSnapshot, setCurrentSemester } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/**
 * One of the caller's own semesters. PATCH only ever marks it current;
 * DELETE removes it with its subjects, classes and their deadlines' links.
 */
export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const { id } = await ctx.params;
  semesterPatch.parse(await readJson(req));
  await setCurrentSemester(user.id, id);
  return NextResponse.json(await loadSnapshot(user.id));
});

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const { id } = await ctx.params;
  await deleteSemester(user.id, id);
  return NextResponse.json(await loadSnapshot(user.id));
});
