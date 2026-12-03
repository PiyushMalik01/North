import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';
import type { MeDTO } from '@/lib/huddle/types';

export const GET = route(async () => {
  const me = await getCurrentUser();
  const user = await prisma.user.findUnique({ where: { id: me.id }, select: { college: true } });
  const body: MeDTO = { ...me, college: user?.college?.trim() || null };
  return NextResponse.json(body);
});
