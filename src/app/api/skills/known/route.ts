import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { readClaims, replaceClaims } from '@/lib/skills/known';

export const dynamic = 'force-dynamic';

const bodySchema = z
  .object({
    skills: z
      .array(
        z
          .object({
            nodeId: z.string().min(1).max(64),
            level: z.enum(['beginner', 'intermediate', 'advanced']),
          })
          .strict()
      )
      .max(50),
  })
  .strict();

/** The skills the learner says they know, with any placement result. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json({ ok: true, claims: await readClaims(user.id) });
});

/** Replace the learner's whole set of claims. */
export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`skills-known:${user.id}`, 30, 60_000);
  const { skills } = bodySchema.parse(await readJson(req));
  return NextResponse.json({ ok: true, claims: await replaceClaims(user.id, skills) });
});
