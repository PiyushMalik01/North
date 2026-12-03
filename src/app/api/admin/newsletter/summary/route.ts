import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/api/guard';
import { badRequest, readJson, route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { draftSummary } from '@/lib/newsletter/summarise';
import { itemSchema } from '@/lib/newsletter/types';

export const dynamic = 'force-dynamic';

const schema = z
  .object({ nodeId: z.string().min(1).max(40), items: z.array(itemSchema).min(1).max(20) })
  .strict();

/** An AI draft of an issue's summary from its curated links. The admin edits it before sending. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`newsletter-summary:${admin.id}`, 10, 60_000);
  const { nodeId, items } = schema.parse(await readJson(req));
  const node = await prisma.skillNode.findUnique({ where: { id: nodeId }, select: { name: true } });
  if (!node) throw badRequest('Unknown skill');
  return NextResponse.json({ summary: await draftSummary(node.name, items) });
});
