import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { listCommunities } from '@/lib/huddle/communities';
import { newInviteCode, verifiedCollegeId } from '@/lib/huddle/access';
import {
  communitySearchSchema,
  createCommunitySchema,
  nameKey,
  slugify,
} from '@/lib/huddle/schemas';
import { route, readJson, badRequest, conflict } from '@/lib/api/errors';
import type { CommunityDTO } from '@/lib/huddle/types';
import { enforce } from '@/lib/api/rate-limit';

const DAY_MS = 24 * 60 * 60 * 1000;

export const GET = route(async (req: Request) => {
  const me = await getCurrentUser();
  const { q } = communitySearchSchema.parse({
    q: new URL(req.url).searchParams.get('q') ?? undefined,
  });
  return NextResponse.json(await listCommunities(me.id, q || undefined));
});

type Tx = Prisma.TransactionClient;

/** A free slug for `name`: the plain one, or with a short random suffix. */
async function freeSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name).slice(0, 50);
  let slug = base;
  while (await tx.community.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return slug;
}

/** Create a community. The caller owns it and is its first member. */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  const input = createCommunitySchema.parse(await readJson(req));

  const visibility = input.visibility ?? 'OPEN';
  let collegeId: string | null = null;
  if (visibility === 'COLLEGE') {
    collegeId = await verifiedCollegeId(me.id);
    if (!collegeId) throw badRequest('Verify your college membership first');
  }

  let college: string | null = null;
  if (input.forCollege) {
    const user = await prisma.user.findUnique({ where: { id: me.id }, select: { college: true } });
    college = user?.college?.trim() || null;
    if (!college) throw badRequest('Add your college to your profile first');
  }

  // The locks serialise creates of the same name (and of names that share a
  // slug), so the duplicate check, the slug lookup and the insert cannot
  // interleave. Sorted, so two creates always take them in the same order.
  const created = await prisma.$transaction(async (tx) => {
    for (const key of [nameKey(input.name), slugify(input.name)].sort()) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`community:${key}`}))`;
    }
    const taken = await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT id FROM "Community" WHERE lower(regexp_replace(name, '[[:space:]]+', '', 'g')) = ${nameKey(input.name)} LIMIT 1`
    );
    if (taken.length > 0) throw conflict('A community with that name already exists');
    // Counted once the request is valid and the name is free, so a typo or a
    // duplicate does not spend the quota.
    await enforce(`community:${me.id}`, 3, DAY_MS);

    return tx.community.create({
      data: {
        slug: await freeSlug(tx, input.name),
        name: input.name,
        description: input.description,
        college,
        visibility,
        collegeId,
        inviteCode: visibility === 'PRIVATE' ? newInviteCode() : null,
        ownerId: me.id,
        members: { create: { userId: me.id } },
      },
      include: { collegeRef: { select: { name: true } } },
    });
  });

  const dto: CommunityDTO = {
    id: created.id,
    slug: created.slug,
    name: created.name,
    description: created.description,
    college: created.college,
    owned: true,
    memberCount: 1,
    postCount: 0,
    joined: true,
    visibility: created.visibility,
    collegeName: created.collegeRef?.name ?? null,
  };
  return NextResponse.json(dto, { status: 201 });
});
