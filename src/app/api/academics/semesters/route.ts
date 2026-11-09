import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { semesterInput } from '@/lib/academics/schemas';
import { createSemester, loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** Add a semester. The first one a student adds becomes current. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const input = semesterInput.parse(await readJson(req));
  await createSemester(user.id, input);
  return NextResponse.json(await loadSnapshot(user.id), { status: 201 });
});
