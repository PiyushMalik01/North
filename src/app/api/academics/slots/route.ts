import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { slotInput } from '@/lib/academics/schemas';
import { createSlot, loadSnapshot } from '@/lib/academics/service';

export const dynamic = 'force-dynamic';

/** Add a weekly class for one of the caller's subjects. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  enforce(`academics:${user.id}`, 120, 60_000);
  const input = slotInput.parse(await readJson(req));
  await createSlot(user.id, input);
  return NextResponse.json(await loadSnapshot(user.id), { status: 201 });
});
