import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { listApproved, requestCollege } from '@/lib/colleges/catalog';
import { collegeInputSchema } from '@/lib/colleges/schemas';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await requireUser();
  const url = new URL(req.url);
  const q = url.searchParams.get('q')?.trim().slice(0, 100) || undefined;
  const cursor = url.searchParams.get('cursor')?.slice(0, 64) || null;
  return NextResponse.json(await listApproved(q, cursor));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`college-request:${callerKey(req, user.id)}`, 3, 24 * 60 * 60 * 1000);
  const input = collegeInputSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, college: await requestCollege(user.id, input) }, { status: 201 });
});
