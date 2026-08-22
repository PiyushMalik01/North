import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

/**
 * A hosted deployment carrying a localhost `AUTH_URL` builds and serves fine,
 * then issues callback URLs pointing at the developer's own machine, so every
 * sign-in fails while nothing looks broken. `trustHost` already derives the
 * right origin from the request; an explicit value only overrides it. Say so
 * loudly rather than letting login break quietly.
 */
if (
  process.env.NODE_ENV === 'production' &&
  /localhost|127\.0\.0\.1/.test(process.env.AUTH_URL ?? '')
) {
  console.error(
    `[auth] AUTH_URL is set to ${process.env.AUTH_URL} in production. ` +
      'Sign-in will redirect to localhost. Unset AUTH_URL so the request host is used.'
  );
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
