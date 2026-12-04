/**
 * Forgot password.
 *
 * A request never says whether the email has an account: the route answers the
 * same way either way and sends the email after the response. Only a SHA-256 of
 * the token is stored. A link works once, for RESET_MINUTES, and asking again
 * replaces any earlier link. Setting the password records `passwordChangedAt`,
 * which drops every session issued before it (see the jwt callback in
 * `src/lib/auth.ts`).
 */
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email/transport';
import { siteUrl } from '@/lib/site-url';
import { renderResetEmail } from './resetEmail';

export const RESET_MINUTES = 30;
export const RESET_PATH = '/reset-password';

export const forgotSchema = z.strictObject({ email: z.email().max(254) });

export const resetSchema = z.strictObject({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'This link is not valid'),
  password: z.string().min(8, 'Use at least 8 characters').max(200),
});

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function resetUrl(token: string, base: string = siteUrl()): string {
  return `${base.replace(/\/$/, '')}${RESET_PATH}?token=${token}`;
}

/**
 * Make a link for this email and send it, when the email belongs to an active
 * account. Does nothing otherwise. Returns the raw token for tests, or null.
 */
export async function requestReset(normalizedEmail: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, name: true, email: true, status: true },
  });
  if (!user || user.status !== 'ACTIVE') return null;

  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  await prisma.$transaction([
    // One live link at a time: asking again replaces the last one.
    prisma.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } }),
    prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        createdAt: new Date(now),
        expiresAt: new Date(now + RESET_MINUTES * 60_000),
      },
    }),
  ]);

  const mail = renderResetEmail({ name: user.name, url: resetUrl(token), minutes: RESET_MINUTES });
  await sendEmail({ to: user.email, ...mail });
  return token;
}

export type ResetOutcome = 'ok' | 'invalid';

/**
 * Spend a link: set the new password and mark the link used, in one
 * transaction, so a link raced from two tabs sets the password once.
 */
export async function completeReset(token: string, password: string): Promise<ResetOutcome> {
  const hash = await bcrypt.hash(password, 12);
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const claimed = await tx.passwordReset.updateMany({
      where: { tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return 'invalid';

    const row = await tx.passwordReset.findUniqueOrThrow({
      where: { tokenHash: hashToken(token) },
      select: { userId: true, user: { select: { status: true } } },
    });
    if (row.user.status !== 'ACTIVE') return 'invalid';

    await tx.user.update({
      where: { id: row.userId },
      data: { password: hash, passwordChangedAt: now },
    });
    // Any other link for this account is now pointless.
    await tx.passwordReset.deleteMany({ where: { userId: row.userId, usedAt: null } });
    return 'ok';
  });
}
