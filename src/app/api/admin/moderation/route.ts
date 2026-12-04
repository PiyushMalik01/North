import { NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, notFound } from '@/lib/api/errors';
import { REPORT_UPHELD } from '@/lib/huddle/points';

export const dynamic = 'force-dynamic';

const PAGE = 50;

/**
 * The moderation queue, backed by the `Report` table.
 *
 * The old screen rendered four hardcoded items and its Approve/Remove buttons
 * flipped local state and toasted success while the reported content stayed
 * exactly where it was.
 */

type Kind = 'post' | 'comment' | 'message';
type Target = { kind: Kind; id: string };

// The exact shape `nextCursor` emits: the target's latest report time, then its key.
const cursorSchema = z
  .string()
  .max(100)
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\|(post|comment|message):[A-Za-z0-9_-]{1,40}$/);

const querySchema = z.object({
  status: z.enum(['APPROVED', 'REMOVED', 'PENDING']).optional().catch(undefined),
  cursor: cursorSchema.optional(),
});

interface TargetRow {
  key: string;
  postId: string | null;
  commentId: string | null;
  messageId: string | null;
  reports: number;
  auto: boolean;
  latest: Date;
}

export const GET = route(async (req: Request) => {
  await requireAdmin();

  const params = new URL(req.url).searchParams;
  const { status, cursor } = querySchema.parse({
    status: params.get('status') ?? undefined,
    cursor: params.get('cursor') ?? undefined,
  });
  const where: Prisma.ReportWhereInput = status ? { status } : {};

  // Page by target, not by report, so a target's count and automatic flag are
  // always whole. The cursor is the (latest report time, key) of the last target.
  const [cursorTime, cursorKey] = cursor ? cursor.split('|') : [];
  const targets = await prisma.$queryRaw<TargetRow[]>(Prisma.sql`
    SELECT
      CASE WHEN "postId" IS NOT NULL THEN 'post:' || "postId" WHEN "commentId" IS NOT NULL THEN 'comment:' || "commentId" ELSE 'message:' || "messageId" END AS key,
      "postId", "commentId", "messageId",
      COUNT(*)::int AS reports,
      bool_or("reporterId" IS NULL) AS auto,
      MAX("createdAt") AS latest
    FROM "Report"
    ${status ? Prisma.sql`WHERE "status" = ${status}::"ReportStatus"` : Prisma.empty}
    GROUP BY "postId", "commentId", "messageId"
    ${
      cursor
        ? Prisma.sql`HAVING (MAX("createdAt"), CASE WHEN "postId" IS NOT NULL THEN 'post:' || "postId" WHEN "commentId" IS NOT NULL THEN 'comment:' || "commentId" ELSE 'message:' || "messageId" END)
            < (${cursorTime}::timestamp, ${cursorKey})`
        : Prisma.empty
    }
    ORDER BY latest DESC, key DESC
    LIMIT ${PAGE + 1}
  `);

  const hasMore = targets.length > PAGE;
  const page = hasMore ? targets.slice(0, PAGE) : targets;
  const postIds = page.flatMap((t) => (t.postId ? [t.postId] : []));
  const commentIds = page.flatMap((t) => (t.commentId ? [t.commentId] : []));
  const messageIds = page.flatMap((t) => (t.messageId ? [t.messageId] : []));

  const reports = page.length
    ? await prisma.report.findMany({
        where: {
          ...where,
          OR: [{ postId: { in: postIds } }, { commentId: { in: commentIds } }, { messageId: { in: messageIds } }],
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          reporterId: true,
          reason: true,
          note: true,
          status: true,
          postId: true,
          commentId: true,
          messageId: true,
          message: {
            select: { body: true, removedAt: true, sender: { select: { name: true, email: true } } },
          },
          post: {
            select: {
              title: true,
              body: true,
              removedAt: true,
              author: { select: { name: true, email: true } },
            },
          },
          comment: {
            select: {
              body: true,
              removedAt: true,
              postId: true,
              author: { select: { name: true, email: true } },
            },
          },
        },
      })
    : [];

  const byKey = new Map<string, (typeof reports)[number][]>();
  for (const r of reports) {
    const key = r.postId ? `post:${r.postId}` : r.commentId ? `comment:${r.commentId}` : `message:${r.messageId}`;
    byKey.set(key, [...(byKey.get(key) ?? []), r]);
  }

  const items = page.flatMap((t) => {
    const rs = byKey.get(t.key);
    const first = rs?.[0]; // the newest report
    if (!rs || !first) return [];
    const content = first.post ?? first.comment ?? first.message;
    if (!content) return [];
    const person = 'author' in content ? content.author : content.sender;
    const author = person.name ?? person.email;
    const excerpt = first.post
      ? `${first.post.title} - ${first.post.body}`
      : (first.comment?.body ?? first.message!.body);
    const kind: Kind = first.post ? 'post' : first.comment ? 'comment' : 'message';
    return [
      {
        key: t.key,
        kind,
        targetId: (t.postId ?? t.commentId ?? t.messageId)!,
        author,
        excerpt: excerpt.slice(0, 280),
        removed: !!content.removedAt,
        status: first.status,
        reasons: [...new Set(rs.map((r) => r.reason))],
        reportIds: rs.map((r) => r.id),
        reports: t.reports,
        auto: t.auto,
        autoNote: rs.find((r) => r.reporterId === null)?.note ?? null,
        firstReportedAt: t.latest.toISOString(),
        // A chat message has no public page to open.
        postId: first.post ? t.postId : (first.comment?.postId ?? null),
      },
    ];
  });

  const [pending, approved, removed] = await Promise.all([
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.report.count({ where: { status: 'APPROVED' } }),
    prisma.report.count({ where: { status: 'REMOVED' } }),
  ]);

  return NextResponse.json({
    items,
    counts: { pending, approved, removed },
    nextCursor: hasMore
      ? `${page[page.length - 1].latest.toISOString()}|${page[page.length - 1].key}`
      : null,
  });
});

const resolveSchema = z.object({
  kind: z.enum(['post', 'comment', 'message']),
  targetId: z.string().min(1).max(64),
  action: z.enum(['approve', 'remove', 'restore']),
});

export const PATCH = route(async (req: Request) => {
  const admin = await requireAdmin();
  const { kind, targetId, action } = resolveSchema.parse(await readJson(req));

  const target: Target = { kind, id: targetId };
  const exists =
    kind === 'post'
      ? await prisma.post.findUnique({ where: { id: targetId }, select: { authorId: true } })
      : kind === 'comment'
        ? await prisma.comment.findUnique({ where: { id: targetId }, select: { authorId: true } })
        : await prisma.message
            .findUnique({ where: { id: targetId }, select: { senderId: true } })
            .then((m) => m && { authorId: m.senderId });
  if (!exists) throw notFound(`${kind} not found`);

  const now = new Date();
  const reportWhere =
    kind === 'post' ? { postId: targetId } : kind === 'comment' ? { commentId: targetId } : { messageId: targetId };

  // Flip removedAt only if it is not already in that state, so the points move once.
  const setRemoved = async (tx: Prisma.TransactionClient, removedAt: Date | null) => {
    const where = { id: targetId, removedAt: removedAt ? null : { not: null } };
    const { count } =
      kind === 'post'
        ? await tx.post.updateMany({ where, data: { removedAt } })
        : kind === 'comment'
          ? await tx.comment.updateMany({ where, data: { removedAt } })
          : await tx.message.updateMany({ where, data: { removedAt } });
    if (count === 1) {
      await tx.user.update({
        where: { id: exists.authorId },
        data: { socialPoints: { increment: removedAt ? -REPORT_UPHELD : REPORT_UPHELD } },
      });
    }
  };

  await prisma.$transaction(async (tx) => {
    if (action === 'remove') {
      // Soft removal: the row stays for audit, but leaves every feed query.
      await setRemoved(tx, now);
      await tx.report.updateMany({
        where: reportWhere,
        data: { status: 'REMOVED', resolvedById: admin.id, resolvedAt: now },
      });
    } else if (action === 'approve') {
      await tx.report.updateMany({
        where: reportWhere,
        data: { status: 'APPROVED', resolvedById: admin.id, resolvedAt: now },
      });
    } else {
      await setRemoved(tx, null);
      await tx.report.updateMany({
        where: reportWhere,
        data: { status: 'APPROVED', resolvedById: admin.id, resolvedAt: now },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: admin.id,
        action: `admin.moderation.${action}`,
        details: { kind: target.kind, targetId: target.id },
      },
    });
  });

  return NextResponse.json({ ok: true });
});
