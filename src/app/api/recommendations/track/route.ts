import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { HttpError, route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { loadRecommendations } from '@/lib/recommend/service';
import { readableTreesOf } from '@/lib/skills/access';

export const dynamic = 'force-dynamic';

const body = z.object({
  nodeIds: z
    .array(z.string().min(1).max(64))
    .max(30)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Duplicate skill in the track' }),
});

/** Saves the learner's own ordered track. Every id must be a live node of a skill tree the learner may read. */
export const PUT = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`track:${user.id}`, 30, 60_000);
  const { nodeIds } = body.parse(await readJson(req));

  const live = await prisma.skillNode.count({
    where: {
      id: { in: nodeIds },
      retiredAt: null,
      tree: await readableTreesOf(user.id, 'SKILL'),
    },
  });
  if (live !== nodeIds.length) throw new HttpError(400, 'Unknown skill in the track');

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, track: nodeIds },
    update: { track: nodeIds },
  });
  return NextResponse.json(await loadRecommendations(user.id));
});
