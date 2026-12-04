import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { askDoubt, listDoubts } from '@/lib/doubts/doubts';
import { askSchema, listQuery } from '@/lib/doubts/schemas';

export const dynamic = 'force-dynamic';

/** Doubts of the caller's college, newest first. */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listDoubts(user.id, q));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const input = askSchema.parse(await readJson(req));
  await enforce(`doubt-ask:${user.id}`, 10, 24 * 60 * 60 * 1000);
  return NextResponse.json({ ok: true, id: (await askDoubt(user.id, input)).id }, { status: 201 });
});
