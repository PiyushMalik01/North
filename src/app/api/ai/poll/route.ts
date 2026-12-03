import { NextResponse } from 'next/server';
import { z } from 'zod';

import { setChatGPTConnection } from '@/lib/ai/config';
import { OPENAI_CONSTANTS, chatgptOAuthEnabled } from '@/lib/ai/constants';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, HttpError } from '@/lib/api/errors';
import { isEncryptionConfigured } from '@/lib/crypto/secrets';

export const dynamic = 'force-dynamic';

const pollSchema = z.object({
  deviceAuthId: z.string().min(1).max(256),
  userCode: z.string().min(1).max(64),
});

/**
 * Read the `chatgpt_account_id` claim out of an id_token.
 *
 * The token arrives over TLS as the direct response to our own token exchange,
 * so it is not attacker-supplied - but its signature is NOT verified here, and
 * the value is used only to populate a request header. Nothing is authorized on
 * the strength of it. Do not extend this to read a claim that grants access.
 */
function accountIdFromIdToken(idToken: unknown): string | null {
  if (typeof idToken !== 'string') return null;
  const payload = idToken.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Record<
      string,
      unknown
    >;
    const scoped = claims['https://api.openai.com/auth'] as
      | { chatgpt_account_id?: unknown }
      | undefined;
    const id = scoped?.chatgpt_account_id ?? claims.chatgpt_account_id;
    return typeof id === 'string' && id ? id : null;
  } catch {
    return null;
  }
}

export const POST = route(async (req: Request) => {
  await requireAdmin();

  if (!chatgptOAuthEnabled) {
    throw new HttpError(501, 'ChatGPT sign-in is disabled.');
  }
  if (!isEncryptionConfigured()) {
    throw new HttpError(503, 'SECRETS_ENCRYPTION_KEY is not configured.');
  }

  const { deviceAuthId, userCode } = pollSchema.parse(await readJson(req));

  let pollRes: Response;
  try {
    pollRes = await fetch(OPENAI_CONSTANTS.POLL_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_auth_id: deviceAuthId, user_code: userCode }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new HttpError(502, 'Could not reach the sign-in service.');
  }

  // Still waiting on the user to approve in their browser.
  if (pollRes.status === 403 || pollRes.status === 404) {
    return NextResponse.json({ status: 'pending' });
  }
  if (pollRes.status === 410) {
    return NextResponse.json({ status: 'expired' }, { status: 410 });
  }

  const pollData = (await pollRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (pollData.error === 'authorization_pending' || pollData.error === 'slow_down') {
    return NextResponse.json({ status: 'pending' });
  }
  if (pollData.error) {
    console.error('[ai:poll] device auth error', pollData.error);
    throw new HttpError(502, 'Sign-in was not completed.');
  }

  const authCode = (pollData.authorization_code ?? pollData.code) as string | undefined;
  const codeVerifier = pollData.code_verifier as string | undefined;
  if (!authCode || !codeVerifier) {
    console.error('[ai:poll] missing authorization_code or code_verifier');
    throw new HttpError(502, 'The sign-in service returned an unexpected response.');
  }

  let tokenRes: Response;
  try {
    tokenRes = await fetch(OPENAI_CONSTANTS.TOKEN_EXCHANGE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: OPENAI_CONSTANTS.CLIENT_ID,
        grant_type: 'authorization_code',
        code: authCode,
        redirect_uri: OPENAI_CONSTANTS.REDIRECT_URI,
        code_verifier: codeVerifier,
      }).toString(),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new HttpError(502, 'Could not reach the token service.');
  }

  if (!tokenRes.ok) {
    // Token-endpoint error bodies routinely echo client_id and redirect_uri.
    console.error('[ai:poll] token exchange failed', tokenRes.status, await tokenRes.text().catch(() => ''));
    throw new HttpError(502, 'Token exchange failed.');
  }

  const tokenData = (await tokenRes.json()) as Record<string, unknown>;
  const accessToken = tokenData.access_token;
  if (typeof accessToken !== 'string' || !accessToken) {
    throw new HttpError(502, 'Token exchange returned no access token.');
  }

  const expiresIn = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : null;

  await setChatGPTConnection({
    accessToken,
    // Persisted so the connection can be refreshed instead of silently dying.
    refreshToken: typeof tokenData.refresh_token === 'string' ? tokenData.refresh_token : null,
    accountId: accountIdFromIdToken(tokenData.id_token),
    expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000) : null,
  });

  // The model is a deliberate admin choice and is no longer overwritten here.
  return NextResponse.json({ status: 'connected' });
});
