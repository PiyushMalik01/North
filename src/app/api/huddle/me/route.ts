import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/huddle/session';
import { route } from '@/lib/api/errors';

export const GET = route(async () => {
  return NextResponse.json(await getCurrentUser());
});
