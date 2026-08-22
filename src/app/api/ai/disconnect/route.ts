import { NextResponse } from 'next/server';
import { z } from 'zod';

import { clearOpenAIKey, clearChatGPTConnection, getConnectionStatus } from '@/lib/ai/config';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const disconnectSchema = z.object({ method: z.enum(['api_key', 'device_code']) });

/**
 * Disconnect exactly the credential the caller named.
 *
 * The previous version cleared *both* credentials from inside its catch block,
 * so a malformed body wiped the whole AI configuration and returned success.
 */
export const POST = route(async (req: Request) => {
  await requireAdmin();
  const { method } = disconnectSchema.parse(await readJson(req));

  if (method === 'api_key') await clearOpenAIKey();
  else await clearChatGPTConnection();

  return NextResponse.json(await getConnectionStatus());
});
