import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { BODY_MAX, NOTIFICATION_KINDS, TITLE_MAX, isInternalLink } from '@/lib/notifications/types';

export const dynamic = 'force-dynamic';

const PAGE = 100;

/** Every announcement, newest first, with how many learners have read each. */
export const GET = route(async () => {
  await requireAdmin();
  const rows = await prisma.announcement.findMany({
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    take: PAGE,
    include: { _count: { select: { reads: true } }, createdBy: { select: { name: true } } },
  });
  return NextResponse.json({
    items: rows.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      body: a.body,
      link: a.link,
      publishedAt: a.publishedAt.toISOString(),
      author: a.createdBy?.name ?? null,
      reads: a._count.reads,
    })),
  });
});

const createSchema = z
  .object({
    kind: z.enum(NOTIFICATION_KINDS).default('SYSTEM'),
    title: z.string().trim().min(1).max(TITLE_MAX),
    body: z.string().trim().max(BODY_MAX).default(''),
    link: z
      .string()
      .trim()
      .max(300)
      .refine((v) => v === '' || isInternalLink(v), {
        message: 'Link must be an in-app path such as /skills',
      })
      .optional(),
    /** Optional future publish time; defaults to now. */
    publishAt: z.iso.datetime().optional(),
  })
  .strict();

/** Publishes an announcement to every learner. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`announce:${admin.id}`, 20, 60_000);
  const input = createSchema.parse(await readJson(req));
  const row = await prisma.announcement.create({
    data: {
      kind: input.kind,
      title: input.title,
      body: input.body,
      link: input.link || null,
      publishedAt: input.publishAt ? new Date(input.publishAt) : new Date(),
      createdById: admin.id,
    },
  });
  return NextResponse.json({ id: row.id }, { status: 201 });
});
