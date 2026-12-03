import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { markRead, readInbox } from '@/lib/notifications/service';

export const dynamic = 'force-dynamic';

const body = z.union([
  z.object({ all: z.literal(true) }).strict(),
  z
    .object({
      ids: z
        .array(z.string().regex(/^[na]:[A-Za-z0-9_-]{1,64}$/))
        .min(1)
        .max(100),
    })
    .strict(),
]);

/** Marks inbox entries read: `{ ids }` for some, `{ all: true }` for everything. Returns the new inbox. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`inbox-read:${user.id}`, 60, 60_000);
  const parsed = body.parse(await readJson(req));
  await markRead(user.id, 'all' in parsed ? 'all' : parsed.ids);
  return NextResponse.json(await readInbox(user.id));
});
