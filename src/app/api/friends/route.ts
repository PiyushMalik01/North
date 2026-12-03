import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { listFriends, requestFriend } from '@/lib/friends/service';

const bodySchema = z.object({ userId: z.string().min(1).max(64) });

export const GET = route(async () => {
  const me = await requireUser();
  return NextResponse.json(await listFriends(me.id));
});

export const POST = route(async (req: Request) => {
  const me = await requireUser();
  await enforce(`friend-request:${me.id}`, 30, 24 * 60 * 60_000);
  const { userId } = bodySchema.parse(await readJson(req));
  return NextResponse.json({ state: await requestFriend(me.id, userId) });
});
