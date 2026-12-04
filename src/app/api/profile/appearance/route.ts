import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { appearanceSchema, readAppearance, saveAppearance } from '@/lib/theme/service';

export const dynamic = 'force-dynamic';

/** The signed-in app's theme and accent, kept on the profile so they follow the learner. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await readAppearance(user.id));
});

export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`appearance:${user.id}`, 30, 60_000);
  const body = appearanceSchema.parse(await readJson(req));
  return NextResponse.json(await saveAppearance(user.id, body));
});
