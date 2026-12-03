import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { draftLessonNote } from '@/lib/lessons/drafts';

export const dynamic = 'force-dynamic';

const schema = z.strictObject({ nodeId: z.string().min(1).max(64) });

/** Ask the AI for a draft note on a skill. The draft waits in the review queue. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const { nodeId } = schema.parse(await readJson(req));
  await enforce(`lessons:draft:${admin.id}`, 5, 60_000);
  const id = await draftLessonNote(nodeId);
  return NextResponse.json({ id }, { status: 201 });
});
