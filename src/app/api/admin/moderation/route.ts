import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Prisma, ReportStatus } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, badRequest, notFound } from '@/lib/api/errors';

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

  const status = new URL(req.url).searchParams.get('status');
  const where: Prisma.ReportWhereInput =
    status === 'APPROVED' || status === 'REMOVED' || status === 'PENDING'
      ? { status: status as ReportStatus }
      : {};

  const reports = await prisma.report.findMany({
    where,
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: PAGE,
    select: {
      id: true,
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
      firstReportedAt: string;
      postId: string | null;
    }
  >();

  for (const r of reports) {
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
    const excerpt = r.post ? `${r.post.title} — ${r.post.body}` : r.comment!.body;

    const existing = byTarget.get(key);
    if (existing) {
      existing.reports += 1;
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
      ? await prisma.post.findUnique({ where: { id: targetId }, select: { id: true } })
      : await prisma.comment.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!exists) throw notFound(`${kind} not found`);

  const now = new Date();
  const reportWhere =
    kind === 'post' ? { postId: targetId } : { commentId: targetId };

  await prisma.$transaction(async (tx) => {
    if (action === 'remove') {
      // Soft removal: the row stays for audit, but leaves every feed query.
      if (kind === 'post') {
        await tx.post.update({ where: { id: targetId }, data: { removedAt: now } });
      } else {
        await tx.comment.update({ where: { id: targetId }, data: { removedAt: now } });
      }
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
      if (kind === 'post') {
        await tx.post.update({ where: { id: targetId }, data: { removedAt: null } });
      } else {
        await tx.comment.update({ where: { id: targetId }, data: { removedAt: null } });
      }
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

/** Guard against a caller sending an unknown action through a stale client. */
export const POST = route(async () => {
  throw badRequest('Use PATCH to resolve a report');
});
