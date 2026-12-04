import { NextResponse } from 'next/server';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { listEvents } from '@/lib/events/read';
import { createEventSchema, listQuerySchema } from '@/lib/events/schemas';
import { createEvent } from '@/lib/events/write';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const query = listQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listEvents(user.id, query, user.role === 'ADMIN'));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`event-create:${callerKey(req, user.id)}`, 10, 24 * 60 * 60 * 1000);
  const input = createEventSchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, event: await createEvent(user, input) }, { status: 201 });
});
