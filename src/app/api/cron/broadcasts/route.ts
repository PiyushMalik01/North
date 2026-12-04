import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireCron } from '@/lib/api/cron';
import { runBroadcastJobs } from '@/lib/broadcasts/service';
import { sendEventsSoon } from '@/lib/events/soon';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Finish unsent college broadcasts, send due broadcast reminders, and tell registrants an event starts soon. */
export const GET = route(async (req: Request) => {
  requireCron(req);
  const jobs = await runBroadcastJobs();
  let eventsSoon = 0;
  try {
    eventsSoon = await sendEventsSoon();
  } catch (err) {
    console.error('[broadcast:events-soon]', err);
  }
  return NextResponse.json({ ...jobs, eventsSoon });
});
