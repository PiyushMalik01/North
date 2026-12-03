import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireCron } from '@/lib/api/cron';
import { sendStudyReminders } from '@/lib/planner/reminders';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Once a day: an inbox reminder for every learner with study planned and nothing ticked yet. */
export const GET = route(async (req: Request) => {
  requireCron(req);
  return NextResponse.json({ reminded: await sendStudyReminders() });
});
