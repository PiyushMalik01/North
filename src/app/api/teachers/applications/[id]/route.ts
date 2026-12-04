import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { decideApplication } from '@/lib/colleges/teachers';
import { decideSchema } from '@/lib/colleges/membership-schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Approve or reject a teacher application. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { decision } = decideSchema.parse(await readJson(req));
  await enforce(`teacher-decide:${user.id}`, 300, 60 * 60 * 1000);
  const { id } = await ctx.params;
  await decideApplication(user.id, id.slice(0, 64), decision);
  return NextResponse.json({ ok: true, status: decision });
});
