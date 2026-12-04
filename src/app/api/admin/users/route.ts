import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, badRequest, notFound, forbidden } from '@/lib/api/errors';
import { displayStreak, levelFromXp } from '@/lib/progress/service';

export const dynamic = 'force-dynamic';

const PAGE = 50;

/**
 * The users table. Previously this screen rendered eight hardcoded people and
 * "Promote to admin" was a `setState` plus a success toast.
 */
export const GET = route(async (req: Request) => {
  await requireAdmin();

  const url = new URL(req.url);
  const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';
  const cursor = url.searchParams.get('cursor')?.slice(0, 64) ?? null;

  const rows = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {},
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      profile: {
        select: { xp: true, dayStreak: true, streakFreezes: true, lastActiveDate: true, rank: true },
      },
    },
  });

  const now = new Date();
  const hasMore = rows.length > PAGE;
  const slice = hasMore ? rows.slice(0, PAGE) : rows;

  return NextResponse.json({
    items: slice.map((u) => ({
      id: u.id,
      name: u.name ?? '(no name)',
      email: u.email,
      role: u.role,
      status: u.status,
      xp: u.profile?.xp ?? 0,
      level: levelFromXp(u.profile?.xp ?? 0),
      rank: u.profile?.rank ?? 'Newcomer',
      streak: u.profile
        ? displayStreak(
            { streak: u.profile.dayStreak, freezes: u.profile.streakFreezes, lastActive: u.profile.lastActiveDate },
            now
          )
        : 0,
      joined: u.createdAt.toISOString(),
    })),
    nextCursor: hasMore ? slice[slice.length - 1].id : null,
  });
});

const patchSchema = z.object({
  userId: z.string().min(1).max(64),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN', 'RECRUITER']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

export const PATCH = route(async (req: Request) => {
  const admin = await requireAdmin();
  const { userId, role, status } = patchSchema.parse(await readJson(req));

  if (role === undefined && status === undefined) throw badRequest('Nothing to update');

  // One lock for every role or status change, taken first, so the read, the
  // count and the write cannot interleave with another admin's change.
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('admin:last-admin'))`;

    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true },
    });
    if (!target) throw notFound('User not found');

    // Guard rails that keep an admin from locking everyone out, including
    // themselves.
    if (target.id === admin.id) {
      if (status === 'SUSPENDED') throw forbidden('You cannot suspend your own account');
      if (role && role !== 'ADMIN') throw forbidden('You cannot remove your own admin access');
    }

    const losingAdmin =
      target.status === 'ACTIVE' &&
      target.role === 'ADMIN' &&
      ((role && role !== 'ADMIN') || status === 'SUSPENDED');
    if (losingAdmin) {
      const remaining = await tx.user.count({
        where: { role: 'ADMIN', status: 'ACTIVE', id: { not: target.id } },
      });
      if (remaining === 0) throw forbidden('That is the last active admin account');
    }

    return tx.user.update({
      where: { id: userId },
      data: { ...(role ? { role } : {}), ...(status ? { status } : {}) },
      select: { id: true, role: true, status: true, name: true, email: true },
    });
  });

  // An audit trail for privilege changes. `ActivityLog` existed and nothing
  // ever wrote to it.
  await prisma.activityLog.create({
    data: {
      userId: admin.id,
      action: 'admin.user.updated',
      details: {
        targetId: updated.id,
        targetEmail: updated.email,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
      },
    },
  });

  return NextResponse.json({ ok: true, user: updated });
});
