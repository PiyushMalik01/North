import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireCron } from '@/lib/api/cron';
import { deliverPending } from '@/lib/newsletter/service';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Emails the next batch of newsletter deliveries. Not scheduled until the owner adds it to vercel.json. */
export const GET = route(async (req: Request) => {
  requireCron(req);
  return NextResponse.json(await deliverPending());
});
