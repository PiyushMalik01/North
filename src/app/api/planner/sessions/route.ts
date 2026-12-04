import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { HttpError, notFound, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { markSession, readTimetable } from '@/lib/planner/timetable';

export const dynamic = 'force-dynamic';

const body = z
  .object({
    day: z.iso.date(),
    nodeId: z.string().min(1).max(64),
    done: z.boolean(),
  })
  .strict();

/** Ticks a study block done or undoes it. Pays nothing: progress still comes from lessons and tests. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`timetable-tick:${user.id}`, 60, 60_000);
  const { day, nodeId, done } = body.parse(await readJson(req));
  const result = await markSession(user.id, day, nodeId, done);
  if (result === 'out-of-range')
    throw new HttpError(400, 'Only today and the last six days can be ticked');
  if (result === 'missing') throw notFound('No such study block');
  return NextResponse.json(await readTimetable(user.id));
});
