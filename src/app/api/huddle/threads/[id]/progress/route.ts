import { NextResponse } from 'next/server';
import { getCurrentUser, requireThreadMember } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';
import { hubBoard, requireGroup } from '@/lib/huddle/hubs';

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await getCurrentUser();
  const { id } = await ctx.params;
  await requireThreadMember(id, me.id);
  await requireGroup(id);
  return NextResponse.json(await hubBoard(id));
});
