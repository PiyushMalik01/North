import NextAuth from 'next-auth';
import { NextResponse, type NextRequest } from 'next/server';
import { authBaseConfig } from '@/lib/auth.config';

/**
 * The single authoritative route gate. (`proxy.ts` is Next 16's name for what
 * used to be `middleware.ts`.)
 *
 * Deny by default: anything not listed as public requires a session. This is
 * instantiated from `authBaseConfig` (no Prisma, no provider secrets) so it can
 * run on the edge; the JWT already carries `id` and `role`, and `lib/auth.ts`
 * re-reads both from the database on a one-minute TTL, so a revoked role stops
 * working here within that window too.
 *
 * Before this existed there was no gate at all in the source tree - only a
 * `middleware.ts.bak` - so every platform route was public.
 *
 * Page-level checks still exist (`app/admin/layout.tsx`, every route handler).
 * This is the outer layer, not the only one.
 */
const { auth } = NextAuth(authBaseConfig);

/**
 * Reachable without a session. Prefix match.
 *
 * `/onboarding` is deliberately NOT here: it writes the user's profile and talks
 * to the AI endpoint, both of which need an identity.
 */
const PUBLIC_PREFIXES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/intro',
  '/blog',
  // The skill catalogue is static, prerendered, and the main public surface
  // worth indexing. It shows no personal data to a signed-out visitor.
  '/skills',
  // Public learner profiles and their resumes. Each page shows a 404 unless
  // the learner switched the public profile on; never email.
  '/u',
  // A credential's public verification page: anyone holding the link can check it.
  '/c',
];

/** Reachable without a session, exact match only. */
const PUBLIC_EXACT = new Set(['/', '/robots.txt', '/sitemap.xml', '/manifest.webmanifest']);

/** Signed-in users are bounced away from these. */
const AUTH_ONLY_WHEN_ANONYMOUS = ['/login', '/signup'];

function isPublic(pathname: string): boolean {
  if (PUBLIC_EXACT.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * The origin the browser actually asked for.
 *
 * Redirects here used to be built with `new URL(path, req.nextUrl.origin)`,
 * which looks safe and is not: when `AUTH_URL` is set, next-auth's
 * `reqWithEnvURL()` rewrites the request's origin to that value before this
 * handler ever runs (see next-auth/lib/env.js). A deployment carrying a
 * localhost `AUTH_URL` therefore answered every gated route with
 * `Location: http://localhost:3000/login`, sending real users to their own
 * machine while the build stayed green.
 *
 * Reading the host back off the request is immune to that rewrite. A relative
 * `Location` would be too, but next-auth parses the header with `new URL()`
 * on the way out and throws on one.
 *
 * Trusting `X-Forwarded-Host` is not a new exposure: `trustHost` already does
 * it, the platform overwrites the header, and the only thing built from it is
 * a path on the caller's own host, so a forged value can misdirect nobody but
 * the forger.
 */
function originOf(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!host) return req.nextUrl.origin;
  const proto =
    req.headers.get('x-forwarded-proto') ??
    (/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isLoggedIn = !!req.auth?.user;
  const role = (req.auth?.user as { role?: string } | undefined)?.role;
  const origin = originOf(req);

  if (isLoggedIn && AUTH_ONLY_WHEN_ANONYMOUS.some((p) => pathname.startsWith(p))) {
    // /after-login resolves the destination by role, so an admin who opens the
    // login page while already signed in still lands on /admin.
    return NextResponse.redirect(new URL('/after-login', origin));
  }

  if (isPublic(pathname)) return pass(req);

  if (!isLoggedIn) {
    const login = new URL('/login', origin);
    login.searchParams.set('callbackUrl', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  // Admin is gated here as well as in its layout, so an unauthorized request
  // gets a real 307 instead of a streamed 200 that redirects client-side.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', origin));
    }
  }

  return pass(req);
});

/**
 * Forward the pathname as a request header.
 *
 * Server layouts cannot see the current path, but they are where the
 * database-backed checks live (maintenance mode, per-zone feature flags) -
 * the edge runtime cannot reach Prisma.
 */
function pass(req: Parameters<Parameters<typeof auth>[0]>[0]): NextResponse {
  const headers = new Headers(req.headers);
  headers.set('x-pathname', req.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  /**
   * Everything except API routes (which guard themselves and must return JSON,
   * not a redirect), Next internals, and static files with an extension.
   */
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|images|.*\\.[\\w]+$).*)'],
};
