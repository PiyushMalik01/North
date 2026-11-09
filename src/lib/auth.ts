import NextAuth, { CredentialsSignin, type NextAuthConfig } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authBaseConfig } from '@/lib/auth.config';
import { callerKey, check } from '@/lib/api/rate-limit';

/** How long a role/status claim may be trusted before it is re-read from the DB. */
const CLAIM_TTL_MS = 60_000;

/** Emails are compared case-insensitively; store and look them up in one form. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Password guessing budget: per account and per client, over 15 minutes. */
const LOGIN_WINDOW_MS = 15 * 60_000;
const LOGIN_LIMIT_PER_EMAIL = 10;
const LOGIN_LIMIT_PER_CLIENT = 30;

/** Surfaces as `res.code === 'rate_limited'` from `signIn(..., { redirect: false })`. */
class LoginRateLimited extends CredentialsSignin {
  code = 'rate_limited';
}

const googleId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

/** Only offer Google when it is actually configured — otherwise the button 500s. */
export const googleEnabled = !!(googleId && googleSecret);

const providers: NextAuthConfig['providers'] = [
  Credentials({
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials, request) {
      const email = credentials?.email;
      const password = credentials?.password;
      if (typeof email !== 'string' || typeof password !== 'string') return null;

      // Check the budget before bcrypt so a guessing run costs us nothing.
      const perEmail = check(`login:e:${normalizeEmail(email)}`, LOGIN_LIMIT_PER_EMAIL, LOGIN_WINDOW_MS);
      const perClient = check(`login:${callerKey(request)}`, LOGIN_LIMIT_PER_CLIENT, LOGIN_WINDOW_MS);
      if (!perEmail.ok || !perClient.ok) throw new LoginRateLimited();

      const user = await prisma.user.findUnique({
        where: { email: normalizeEmail(email) },
        select: { id: true, email: true, name: true, image: true, password: true, status: true },
      });

      // Compare against a dummy hash when the account has no password, so the
      // response time does not reveal whether the email exists.
      const hash = user?.password ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
      const valid = await bcrypt.compare(password, hash);
      if (!user?.password || !valid) return null;
      if (user.status === 'SUSPENDED') return null;

      return { id: user.id, email: user.email, name: user.name, image: user.image };
    },
  }),
];

if (googleEnabled) {
  providers.unshift(Google({ clientId: googleId!, clientSecret: googleSecret! }));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authBaseConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    ...authBaseConfig.callbacks,

    async jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      if (!token.id) return token;

      // Re-read role and status on a short TTL. Without this a demoted admin
      // keeps admin access, and a suspended account keeps its session, until
      // the JWT expires.
      const checkedAt = typeof token.claimsCheckedAt === 'number' ? token.claimsCheckedAt : 0;
      if (Date.now() - checkedAt < CLAIM_TTL_MS) return token;

      const dbUser = await prisma.user.findUnique({
        where: { id: token.id as string },
        select: { role: true, status: true },
      });

      // Deleted or suspended — drop the session entirely.
      if (!dbUser || dbUser.status === 'SUSPENDED') return null;

      token.role = dbUser.role;
      token.claimsCheckedAt = Date.now();
      return token;
    },
  },
});
