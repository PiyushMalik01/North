import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/**
 * The signed-in student's academics: semesters, subjects, timetable, deadlines,
 * and the past papers and mocks that match their subject codes.
 *
 * Every write under /api/academics/* answers with this same snapshot, so the
 * client replaces its cache in one step instead of patching it piecemeal.
 */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await loadSnapshot(user.id));
});
