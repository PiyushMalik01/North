import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route, readJson, badRequest, conflict, forbidden, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { canManage, newInviteCode, verifiedCollegeId } from '@/lib/huddle/access';
import { communityInclude, toCommunityDTO } from '@/lib/huddle/communities';
import { nameKey, updateCommunitySchema } from '@/lib/huddle/schemas';
import type { CommunityDetailDTO } from '@/lib/huddle/types';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ slug: string }> };

async function load(slug: string, userId: string) {
  return prisma.community.findUnique({ where: { slug }, include: communityInclude(userId) });
}

function detail(c: NonNullable<Awaited<ReturnType<typeof load>>>, userId: string, role: string | undefined): CommunityDetailDTO {
  const manage = canManage(c, userId, role);
  const dto = toCommunityDTO(c, userId);
  return {
    ...dto,
    canManage: manage,
    inviteCode: manage ? c.inviteCode : null,
    archived: !!c.archivedAt,
    // Admins manage any community but read a members-only one only if they join it.
    canRead: dto.visibility === 'OPEN' || dto.joined,
  };
}

/**
 * One community. A private or college community is described to anyone who
 * has its address (so an invite link can show what you are joining), but its
 * posts stay behind membership. An archived one is visible only to its owner
 * and admins.
 */
export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const c = await load(slug, user.id);
  if (!c || (c.archivedAt && !canManage(c, user.id, user.role))) throw notFound('Community not found');
  if (c.visibility === 'COLLEGE' && !c.members.length && user.role !== 'ADMIN') {
    // College communities stay out of sight for everyone outside that college.
    const mine = await verifiedCollegeId(user.id);
    if (!mine || mine !== c.collegeId) throw notFound('Community not found');
  }
  return NextResponse.json(detail(c, user.id, user.role));
});

/** The owner or an admin changes the name, description or who can join. */
export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  await enforce(`community-edit:${user.id}`, 20, 60 * 60_000);
  const { slug } = await ctx.params;
  const input = updateCommunitySchema.parse(await readJson(req));
  const c = await load(slug, user.id);
  if (!c || (c.archivedAt && !canManage(c, user.id, user.role))) throw notFound('Community not found');
  if (!canManage(c, user.id, user.role)) throw forbidden('Only the owner can change this community');
  if (input.restore && user.role !== 'ADMIN') throw forbidden('Only an admin can restore a community');

  const data: Prisma.CommunityUpdateInput = {};
  if (input.description !== undefined) data.description = input.description;
  if (input.restore) data.archivedAt = null;

  const visibility = input.visibility ?? c.visibility;
  if (input.visibility && input.visibility !== c.visibility) {
    data.visibility = input.visibility;
    if (input.visibility === 'COLLEGE') {
      const mine = await verifiedCollegeId(user.id);
      // The owner's own verified college; an admin keeps an existing one.
      const collegeId = mine ?? (user.role === 'ADMIN' ? c.collegeId : null);
      if (!collegeId) throw badRequest('Verify your college membership first');
      data.collegeRef = { connect: { id: collegeId } };
    } else {
      data.collegeRef = { disconnect: true };
    }
    data.inviteCode = input.visibility === 'PRIVATE' ? newInviteCode() : null;
  } else if (input.rotateCode) {
    if (visibility !== 'PRIVATE') throw badRequest('Only a private community has an invite code');
    data.inviteCode = newInviteCode();
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.name !== undefined && input.name !== c.name) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`community:${nameKey(input.name)}`}))`;
      const taken = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM "Community" WHERE lower(regexp_replace(name, '[[:space:]]+', '', 'g')) = ${nameKey(input.name)} AND id <> ${c.id} LIMIT 1`
      );
      if (taken.length > 0) throw conflict('A community with that name already exists');
      data.name = input.name;
    }
    await tx.community.update({ where: { id: c.id }, data });
    await tx.activityLog.create({
      data: { userId: user.id, action: 'huddle.community.update', details: { communityId: c.id, fields: Object.keys(input) } },
    });
    return tx.community.findUniqueOrThrow({ where: { id: c.id }, include: communityInclude(user.id) });
  });

  return NextResponse.json(detail(updated, user.id, user.role));
});

/**
 * Archive. Posts, comments and memberships stay for the record, but the
 * community leaves every list, feed and search and takes nothing new. An admin
 * can restore it with `PATCH { restore: true }`.
 */
export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { slug } = await ctx.params;
  const c = await prisma.community.findUnique({ where: { slug }, select: { id: true, ownerId: true, archivedAt: true, visibility: true, collegeId: true, inviteCode: true } });
  if (!c) throw notFound('Community not found');
  if (!canManage(c, user.id, user.role)) throw forbidden('Only the owner can archive this community');
  if (!c.archivedAt) {
    await prisma.$transaction([
      prisma.community.update({ where: { id: c.id }, data: { archivedAt: new Date() } }),
      prisma.activityLog.create({ data: { userId: user.id, action: 'huddle.community.archive', details: { communityId: c.id } } }),
    ]);
  }
  return new Response(null, { status: 204 });
});
