import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { escapeLike, userSearchSchema } from '@/lib/huddle/schemas';
import { route } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import type { PersonDTO } from '@/lib/huddle/types';

export const GET = route(async (req: Request) => {
  const me = await getCurrentUser();
  await enforce(`people:${me.id}`, 15, 60_000);
  const { q } = userSearchSchema.parse({ q: new URL(req.url).searchParams.get('q') ?? '' });

  const rows = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      id: { not: me.id },
      name: { contains: escapeLike(q), mode: 'insensitive' },
      blocking: { none: { blockedId: me.id } },
    },
    select: { id: true, name: true, college: true },
    orderBy: { name: 'asc' },
    take: 10,
  });

  const data: PersonDTO[] = rows.map((u) => ({ id: u.id, name: u.name ?? 'anon', college: u.college }));
  return NextResponse.json(data);
});
