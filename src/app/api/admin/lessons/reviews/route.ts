import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { listReviews, reviewAction, reviewLesson } from '@/lib/lessons/reviews';

export const dynamic = 'force-dynamic';

/** Draft lessons and flagged published lessons waiting for a person. */
export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json({ items: await listReviews() });
});

export const POST = route(async (req: Request) => {
  await requireAdmin();
  await reviewLesson(reviewAction.parse(await readJson(req)));
  return NextResponse.json({ ok: true });
});
