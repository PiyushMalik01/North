import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { listSubjects, setSubjects } from '@/lib/subjects/service';

export const dynamic = 'force-dynamic';

// The count and duplicate rules live in setSubjects; this only checks the shape.
const bodySchema = z.object({ slugs: z.array(z.string().min(1).max(100)).max(100) });

/** The subject trees the caller may read, followed ones first. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json({ ok: true, subjects: await listSubjects(user.id) });
});

/** Replace the set of subjects the caller follows; returns the new list. */
export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`subjects:${user.id}`, 30, 60_000);
  const { slugs } = bodySchema.parse(await readJson(req));
  await setSubjects(user.id, slugs);
  return NextResponse.json({ ok: true, subjects: await listSubjects(user.id) });
});
