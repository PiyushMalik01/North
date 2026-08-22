import { NextResponse } from 'next/server';
import { z } from 'zod';

import { setOpenAIKey } from '@/lib/ai/config';
import { OPENAI_CONSTANTS, chatgptOAuthEnabled, looksLikeOpenAIKey } from '@/lib/ai/constants';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, badRequest, HttpError } from '@/lib/api/errors';
import { isEncryptionConfigured } from '@/lib/crypto/secrets';

export const dynamic = 'force-dynamic';

const connectSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('api_key'), key: z.string().min(20).max(400) }),
  z.object({ method: z.literal('device_code') }),
]);

/** Confirm the key actually works before storing it, so the admin panel cannot
 *  report "connected" for a typo. */
async function verifyKey(key: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new HttpError(502, 'Could not reach OpenAI to verify the key.');
  }
  if (res.status === 401 || res.status === 403) {
    throw badRequest('OpenAI rejected that key.');
  }
  if (!res.ok) {
    // Log the detail, tell the admin nothing that could echo key material back.
    console.error('[ai:connect] key verification returned', res.status);
    throw new HttpError(502, 'OpenAI returned an unexpected response while verifying the key.');
  }
}

export const POST = route(async (req: Request) => {
  await requireAdmin();
  const body = connectSchema.parse(await readJson(req));

  if (!isEncryptionConfigured()) {
    throw new HttpError(
      503,
      'SECRETS_ENCRYPTION_KEY is not configured. Set it before connecting a provider.'
    );
  }

  if (body.method === 'api_key') {
    const key = body.key.trim();
    if (!looksLikeOpenAIKey(key)) throw badRequest('That does not look like an OpenAI API key.');

    await verifyKey(key);
    await setOpenAIKey(key);

    // Only ever the last four. The old response returned the first five too.
    return NextResponse.json({ connected: true, hint: key.slice(-4) });
  }

  if (!chatgptOAuthEnabled) {
    throw new HttpError(
      501,
      'ChatGPT sign-in is disabled. Connect an OpenAI API key, or set CHATGPT_OAUTH_ENABLED=true.'
    );
  }

  let res: Response;
  try {
    res = await fetch(OPENAI_CONSTANTS.DEVICE_CODE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: OPENAI_CONSTANTS.CLIENT_ID }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new HttpError(502, 'Could not reach the sign-in service.');
  }

  if (!res.ok) {
    // The upstream body can echo client configuration; keep it server-side.
    console.error('[ai:connect] device code request failed', res.status, await res.text().catch(() => ''));
    throw new HttpError(502, 'The sign-in service rejected the request.');
  }

  const data = (await res.json()) as Record<string, unknown>;
  const deviceAuthId = (data.device_code ?? data.device_auth_id) as string | undefined;
  const userCode = data.user_code as string | undefined;
  if (!deviceAuthId || !userCode) {
    console.error('[ai:connect] device code response missing fields');
    throw new HttpError(502, 'The sign-in service returned an unexpected response.');
  }

  return NextResponse.json({
    deviceAuthId,
    userCode,
    verificationUrl:
      (data.verification_uri as string | undefined) ??
      (data.verification_url as string | undefined) ??
      OPENAI_CONSTANTS.VERIFICATION_URL,
    expiresIn: (data.expires_in as number | undefined) ?? OPENAI_CONSTANTS.DEVICE_CODE_EXPIRY_S,
    interval: (data.interval as number | undefined) ?? 5,
  });
});
