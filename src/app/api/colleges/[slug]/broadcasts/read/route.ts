import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { collegeIdOf } from '@/lib/broadcasts/service';
import { markBroadcastsRead } from '@/lib/broadcasts/receipts';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const body = z.strictObject({ ids: z.array(z.string().min(1).max(64)).min(1).max(40) });

/**
 * A member saw these broadcasts on the college page: count them as read. Only
 * the caller's own inbox rows change, and only for broadcasts of this college.
 */
export const POST = route(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const user = await requireUser();
  await enforce(`broadcast-read:${user.id}`, 60, 60_000);
  const collegeId = await collegeIdOf((await ctx.params).slug);
  const { ids } = body.parse(await readJson(req));
  const mine = await prisma.broadcast.findMany({
    where: { id: { in: ids }, collegeId },
    select: { id: true },
  });
  const changed = await markBroadcastsRead(
    user.id,
    mine.map((b) => b.id)
  );
  return NextResponse.json({ ok: true, changed });
});
