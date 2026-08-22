import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

/**
 * Ignore an `AUTH_URL` that points at a developer's machine.
 *
 * next-auth does not merely read this value, it rewrites the incoming request
 * with it: `reqWithEnvURL()` replaces the request origin before any handler
 * runs. A deployment carrying `AUTH_URL=http://localhost:3000` therefore sends
 * every gated route, every callback URL and every OAuth `redirect_uri` to
 * localhost, while the build stays green and the pages render fine.
 *
 * A loopback address cannot be right for a deployment that is not itself
 * running on the browser's machine, so it is treated as absent rather than
 * obeyed. `trustHost` then derives the origin from the request, which is the
 * only thing that works when the deployment URL changes per deploy.
 *
 * Cleared on both keys because next-auth falls back to `NEXTAUTH_URL`.
 */
const LOOPBACK = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

if (process.env.NODE_ENV === 'production') {
  for (const key of ['AUTH_URL', 'NEXTAUTH_URL'] as const) {
    const value = process.env[key];
    if (!value || !LOOPBACK.test(value.replace(/\/$/, ''))) continue;
    console.error(
      `[auth] ${key} is set to ${value} in this deployment. A loopback address ` +
        'cannot be reached by users, so it is being ignored and the request host ' +
        `used instead. Remove ${key} from the deployment environment.`
    );
    process.env[key] = '';
  }
}

/**
 * The half of the auth config that contains no Prisma and no provider secrets.
 *
 * `proxy.ts` instantiates NextAuth from this alone so the gate can run on
 * the edge, where the Prisma adapter cannot. `lib/auth.ts` spreads it and adds
 * the adapter, the providers, and the DB-backed `jwt` callback, so there is one
 * source of truth for `secret`, `pages`, and the session shape.
 */
export const authBaseConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    newUser: '/onboarding',
  },
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        // `session.user` is typed from the adapter here, not from the augmented
        // `Session` interface, so the role is attached explicitly.
        Object.assign(session.user, {
          id: token.id as string,
          role: (token.role as Role) ?? 'STUDENT',
        });
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
