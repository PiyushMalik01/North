import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Prisma, ReportStatus } from '@prisma/client';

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

type Target = { kind: 'post' | 'comment'; id: string };

export const GET = route(async (req: Request) => {
  await requireAdmin();

  const url = new URL(req.url);
  const status = url.searchParams.get('status');
  const cursor = url.searchParams.get('cursor')?.slice(0, 64) ?? null;
  const where: Prisma.ReportWhereInput =
    status === 'APPROVED' || status === 'REMOVED' || status === 'PENDING'
      ? { status: status as ReportStatus }
      : {};

  const reports = await prisma.report.findMany({
    where,
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      reporterId: true,
      reason: true,
      note: true,
      status: true,
      createdAt: true,
      resolvedAt: true,
      reporter: { select: { name: true, email: true } },
      post: {
        select: {
          id: true,
          title: true,
          body: true,
          removedAt: true,
          author: { select: { name: true, email: true } },
        },
      },
      comment: {
        select: {
          id: true,
          body: true,
          removedAt: true,
          postId: true,
          author: { select: { name: true, email: true } },
        },
      },
    },
  });

  const hasMore = reports.length > PAGE;
  const page = hasMore ? reports.slice(0, PAGE) : reports;

  // Group by target: five reports on one post is one decision, not five.
  const byTarget = new Map<
    string,
    {
      key: string;
      kind: 'post' | 'comment';
      targetId: string;
      author: string;
      excerpt: string;
      removed: boolean;
      status: string;
      reasons: string[];
      reportIds: string[];
      reports: number;
      auto: boolean;
      autoNote: string | null;
      firstReportedAt: string;
      postId: string | null;
    }
  >();

  for (const r of page) {
    const target = r.post
      ? { kind: 'post' as const, id: r.post.id }
      : r.comment
        ? { kind: 'comment' as const, id: r.comment.id }
        : null;
    if (!target) continue;

    const key = `${target.kind}:${target.id}`;
    const author = r.post
      ? (r.post.author.name ?? r.post.author.email)
      : (r.comment!.author.name ?? r.comment!.author.email);
    const excerpt = r.post ? `${r.post.title} - ${r.post.body}` : r.comment!.body;

    const existing = byTarget.get(key);
    const auto = r.reporterId === null;
    if (existing) {
      existing.reports += 1;
      if (auto) {
        existing.auto = true;
        existing.autoNote = r.note;
      }
      existing.reportIds.push(r.id);
      if (!existing.reasons.includes(r.reason)) existing.reasons.push(r.reason);
      continue;
    }

    byTarget.set(key, {
      key,
      kind: target.kind,
      targetId: target.id,
      author,
      excerpt: excerpt.slice(0, 280),
      removed: !!(r.post?.removedAt ?? r.comment?.removedAt),
      status: r.status,
      reasons: [r.reason],
      reportIds: [r.id],
      reports: 1,
      auto,
      autoNote: auto ? r.note : null,
      firstReportedAt: r.createdAt.toISOString(),
      postId: r.post ? r.post.id : (r.comment?.postId ?? null),
    });
  }

  const [pending, approved, removed] = await Promise.all([
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.report.count({ where: { status: 'APPROVED' } }),
    prisma.report.count({ where: { status: 'REMOVED' } }),
  ]);

  return NextResponse.json({
    items: [...byTarget.values()],
    counts: { pending, approved, removed },
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
});

const resolveSchema = z.object({
  kind: z.enum(['post', 'comment']),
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
      : await prisma.comment.findUnique({ where: { id: targetId }, select: { authorId: true } });
  if (!exists) throw notFound(`${kind} not found`);

  const now = new Date();
  const reportWhere = kind === 'post' ? { postId: targetId } : { commentId: targetId };

  // Flip removedAt only if it is not already in that state, so the points move once.
  const setRemoved = async (tx: Prisma.TransactionClient, removedAt: Date | null) => {
    const where = { id: targetId, removedAt: removedAt ? null : { not: null } };
    const { count } =
      kind === 'post'
        ? await tx.post.updateMany({ where, data: { removedAt } })
        : await tx.comment.updateMany({ where, data: { removedAt } });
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
