import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

/**
 * The half of the auth config that contains no Prisma and no provider secrets.
 *
 * `middleware.ts` instantiates NextAuth from this alone so the gate can run on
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
