import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { listCommunities } from '@/lib/huddle/communities';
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

/** A free slug for `name`: the plain one, or with a short random suffix. */
async function freeSlug(name: string): Promise<string> {
  const base = slugify(name).slice(0, 50);
  let slug = base;
  while (await prisma.community.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return slug;
}

/** Create a community. The caller owns it and is its first member. */
export const POST = route(async (req: Request) => {
  const me = await getCurrentUser();
  const input = createCommunitySchema.parse(await readJson(req));

  let college: string | null = null;
  if (input.forCollege) {
    const user = await prisma.user.findUnique({ where: { id: me.id }, select: { college: true } });
    college = user?.college?.trim() || null;
    if (!college) throw badRequest('Add your college to your profile first');
  }

  const taken = await prisma.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT id FROM "Community" WHERE lower(regexp_replace(name, '[[:space:]]+', '', 'g')) = ${nameKey(input.name)} LIMIT 1`
  );
  if (taken.length > 0) throw conflict('A community with that name already exists');

  // Counted only once the request is valid, so a typo does not spend the quota.
  await enforce(`community:${me.id}`, 3, DAY_MS);

  try {
    const created = await prisma.community.create({
      data: {
        slug: await freeSlug(input.name),
        name: input.name,
        description: input.description,
        college,
        ownerId: me.id,
        members: { create: { userId: me.id } },
      },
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
    };
    return NextResponse.json(dto, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw conflict('That community was just created, try again');
    }
    throw err;
  }
});
