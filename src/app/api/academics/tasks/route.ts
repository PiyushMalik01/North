import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { taskInput } from '@/lib/academics/schemas';
import { createTask, loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** Add an exam, assignment, quiz or project deadline. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const input = taskInput.parse(await readJson(req));
  await createTask(user.id, input);
  return NextResponse.json(await loadSnapshot(user.id), { status: 201 });
});
