import { NextResponse } from 'next/server';
import { getAllContent, mutateContent } from '@/lib/content/db';
import { mutationSchema } from '@/lib/content/schemas';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

/** The learning catalogue is public: it is what the marketing and course pages
 *  render for signed-out visitors. */
export const GET = route(async () => {
  return NextResponse.json(await getAllContent());
});

export const POST = route(async (request: Request) => {
  await requireAdmin();
  const { entity, op, id, data } = mutationSchema.parse(await readJson(request));
  const affectedId = await mutateContent(entity, op, id, data);
  return NextResponse.json({ ok: true, id: affectedId });
});
