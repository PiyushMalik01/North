import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { listDuos } from '@/lib/friends/duo';

export const GET = route(async () => {
  const me = await requireUser();
  return NextResponse.json({ duos: await listDuos(me.id) });
});
