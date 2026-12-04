import { NextResponse } from 'next/server';
import { route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { leaveCollege, myCollege } from '@/lib/colleges/membership';

export const dynamic = 'force-dynamic';

/** Your college membership and any pending teacher application. */
export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await myCollege(user.id));
});

/** Leave your college. */
export const DELETE = route(async () => {
  const user = await requireUser();
  await enforce(`college-leave:${user.id}`, 10, 24 * 60 * 60 * 1000);
  await leaveCollege(user.id);
  return NextResponse.json({ ok: true });
});
