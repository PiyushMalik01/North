import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { startBody, summaryQuery } from '@/lib/assessments/schemas';
import { readSummary } from '@/lib/assessments/read';
import { startAttempt } from '@/lib/assessments/service';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const query = summaryQuery.parse({ skill: new URL(req.url).searchParams.get('skill') ?? '' });
  return NextResponse.json({ summary: await readSummary(user.id, query.skill) });
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`assessments:start:${user.id}`, 10, 60 * 60_000);
  const body = startBody.parse(await readJson(req));
  return NextResponse.json({ attempt: await startAttempt(user.id, body.skill) });
});
