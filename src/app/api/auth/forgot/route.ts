import { NextResponse, after } from 'next/server';

import { normalizeEmail } from '@/lib/auth';
import { route, readJson } from '@/lib/api/errors';
import { callerKey, checkShared, enforce } from '@/lib/api/rate-limit';
import { forgotSchema, requestReset } from '@/lib/auth/reset';

export const dynamic = 'force-dynamic';

/**
 * Ask for a reset link. The answer is the same whether or not the email has an
 * account, and the email goes out after the response, so neither the body nor
 * the timing tells a caller which emails are registered.
 */
export const POST = route(async (request: Request) => {
  await enforce(`forgot:${callerKey(request)}`, 5, 60 * 60_000);
  const { email } = forgotSchema.parse(await readJson(request));
  const normalized = normalizeEmail(email);

  // Per address, silently: a flood of links to one inbox stops, and the caller
  // cannot tell a throttled address from an unknown one.
  const perEmail = await checkShared(`forgot:e:${normalized}`, 3, 60 * 60_000);
  if (perEmail.ok) {
    after(() =>
      requestReset(normalized).catch((err) => console.error('[auth] reset email failed', err))
    );
  }

  return NextResponse.json({ ok: true });
});
