import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readSharing, saveSharing, sharingSchema } from '@/lib/careers/sharing';

export const dynamic = 'force-dynamic';

/** The caller's public handle and the two consent switches. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await readSharing(user.id));
});

export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`sharing:${user.id}`, 20, 60_000);
  const body = sharingSchema.parse(await readJson(req));
  return NextResponse.json(await saveSharing(user.id, body));
});
