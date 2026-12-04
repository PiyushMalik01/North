import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { awardsLeftToday } from '@/lib/huddle/awards';
import { route } from '@/lib/api/errors';
import type { MeDTO } from '@/lib/huddle/types';

export const GET = route(async () => {
  const me = await getCurrentUser();
  const [user, left, member] = await Promise.all([
    prisma.user.findUnique({ where: { id: me.id }, select: { college: true, socialPoints: true } }),
    awardsLeftToday(me.id),
    prisma.collegeMember.findUnique({
      where: { userId: me.id },
      select: { status: true, college: { select: { name: true } } },
    }),
  ]);
  const body: MeDTO = {
    ...me,
    college: user?.college?.trim() || null,
    verifiedCollege: member?.status === 'ACTIVE' ? member.college.name : null,
    points: user?.socialPoints ?? 0,
    awardsLeftToday: left,
  };
  return NextResponse.json(body);
});
