import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { subjectInput } from '@/lib/academics/schemas';
import { createSubject, loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** Add a subject to one of the caller's semesters. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const input = subjectInput.parse(await readJson(req));
  await createSubject(user.id, input);
  return NextResponse.json(await loadSnapshot(user.id), { status: 201 });
});
