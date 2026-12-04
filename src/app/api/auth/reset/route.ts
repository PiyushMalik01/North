import { NextResponse } from 'next/server';

import { route, readJson, badRequest } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';
import { completeReset, resetSchema } from '@/lib/auth/reset';

export const dynamic = 'force-dynamic';

/** Spend a reset link on a new password. */
export const POST = route(async (request: Request) => {
  await enforce(`reset:${callerKey(request)}`, 10, 15 * 60_000);
  const { token, password } = resetSchema.parse(await readJson(request));
  const outcome = await completeReset(token, password);
  if (outcome !== 'ok') {
    throw badRequest('This link has expired or was already used. Ask for a new one.');
  }
  return NextResponse.json({ ok: true });
});
