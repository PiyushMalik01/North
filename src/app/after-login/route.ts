import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { landingPath, safeInternalPath } from '@/lib/auth/landing';

/**
 * Where a session lands after signing in.
 *
 * One authoritative place, on the server, because the client cannot know the
 * role: the login form used to `router.push('/dashboard')` unconditionally, so
 * an ADMIN was dropped onto the student dashboard and had to find /admin by
 * hand. It also discarded the `callbackUrl` the route gate attaches when it
 * bounces an anonymous request, so signing in from a deep link lost the
 * destination.
 */
export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const requested = url.searchParams.get('callbackUrl');
  const session = await auth();
  const user = session?.user as { role?: string } | undefined;

  if (!user) {
    const login = new URL('/login', url.origin);
    const back = safeInternalPath(requested);
    if (back) login.searchParams.set('callbackUrl', back);
    return NextResponse.redirect(login);
  }

  return NextResponse.redirect(new URL(landingPath(user.role, requested), url.origin));
}
