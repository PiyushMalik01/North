import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readInbox } from '@/lib/notifications/service';

export const dynamic = 'force-dynamic';

/** The signed-in learner's inbox: personal notifications and announcements, newest first. */
export const GET = route(async () => {
  const user = await requireUser();
  await enforce(`inbox:${user.id}`, 120, 60_000);
  return NextResponse.json(await readInbox(user.id));
});
