import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { setSubscription } from '@/lib/newsletter/service';

export const dynamic = 'force-dynamic';

const schema = z.object({ nodeId: z.string().min(1).max(40), subscribed: z.boolean() }).strict();

export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`newsletter-sub:${user.id}`, 60, 60_000);
  const { nodeId, subscribed } = schema.parse(await readJson(req));
  await setSubscription(user.id, nodeId, subscribed);
  return NextResponse.json({ nodeId, subscribed });
});
