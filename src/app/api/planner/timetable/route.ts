import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readTimetable, saveWeekMinutes } from '@/lib/planner/timetable';
import { MAX_DAY_MINUTES, STEP } from '@/lib/planner/schedule';

export const dynamic = 'force-dynamic';

/** The learner's study timetable. Reading repairs missed days and rebuilds what is ahead. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`timetable:${user.id}`, 60, 60_000);
  return NextResponse.json(await readTimetable(user.id));
});

const body = z
  .object({
    minutes: z.union([
      z.array(z.number().int().min(0).max(MAX_DAY_MINUTES).multipleOf(STEP)).length(7),
      z.array(z.number()).length(0),
    ]),
  })
  .strict();

/** Saves minutes per weekday, Monday first, in quarter hours; an empty list goes back to weekly hours. */
export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`timetable-save:${user.id}`, 20, 60_000);
  const { minutes } = body.parse(await readJson(req));
  await saveWeekMinutes(user.id, minutes);
  return NextResponse.json(await readTimetable(user.id));
});
