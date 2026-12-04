import NextAuth, { type NextAuthConfig } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { issuedBeforePasswordChange } from '@/lib/auth/sessionAge';
import { prisma } from '@/lib/prisma';
import { authBaseConfig } from '@/lib/auth.config';
import { verifyCollegeOnSignIn } from '@/lib/colleges/membership';
import { callerKey, checkShared } from '@/lib/api/rate-limit';
import {
  PLACEHOLDER_PASSWORD_HASH,
  SIGN_IN_LIMIT_PER_CALLER,
  SIGN_IN_LIMIT_PER_EMAIL,
  SIGN_IN_WINDOW_MS,
} from '@/lib/auth/timing';

/** How long a role/status claim may be trusted before it is re-read from the DB. */
const CLAIM_TTL_MS = 60_000;

/** Emails are compared case-insensitively; store and look them up in one form. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const googleId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

/** Only offer Google when it is actually configured - otherwise the button 500s. */
const googleEnabled = !!(googleId && googleSecret);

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

      // Slow down password guessing. Counted per target email and per caller, so
      // neither one account nor one address can be hammered. Over the limit the
      // attempt fails exactly like a wrong password.
      const byEmail = await checkShared(`signin:e:${normalizeEmail(email)}`, SIGN_IN_LIMIT_PER_EMAIL, SIGN_IN_WINDOW_MS);
      const byCaller = await checkShared(`signin:${callerKey(request)}`, SIGN_IN_LIMIT_PER_CALLER, SIGN_IN_WINDOW_MS);
      if (!byEmail.ok || !byCaller.ok) return null;

      const user = await prisma.user.findUnique({
        where: { email: normalizeEmail(email) },
        select: { id: true, email: true, name: true, image: true, password: true, status: true },
      });

      // Compare against a placeholder hash when the account has no password, so
      // the response time does not reveal whether the email exists.
      const hash = user?.password ?? PLACEHOLDER_PASSWORD_HASH;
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
  events: {
    // A verified Google email on an approved college domain proves membership. Never throws.
    signIn: verifyCollegeOnSignIn,
  },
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
        select: { role: true, status: true, passwordChangedAt: true },
      });

      // Deleted or suspended - drop the session entirely.
      if (!dbUser || dbUser.status === 'SUSPENDED') return null;
      // Signed in before the password was reset - drop it, so a reset locks out
      // whoever else had the account.
      if (issuedBeforePasswordChange(token.iat, dbUser.passwordChangedAt)) return null;

      token.role = dbUser.role;
      token.claimsCheckedAt = Date.now();
      return token;
    },
  },
});
