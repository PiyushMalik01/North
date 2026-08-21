import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getConnectionStatus, setGenerationSettings, ALLOWED_MODELS } from '@/lib/ai/config';
import { requireAdmin } from '@/lib/api/guard';
import { route, readJson, badRequest } from '@/lib/api/errors';

export const dynamic = 'force-dynamic';

const patchSchema = z
  .object({
    model: z.enum(ALLOWED_MODELS).optional(),
    temperature: z.number().min(0).max(2).optional(),
    systemPrompt: z.string().max(8000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

/** Admin-only: this reports whether a credential exists and its last 4 chars. */
export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json(await getConnectionStatus());
});

export const PATCH = route(async (req: Request) => {
  await requireAdmin();
  const patch = patchSchema.parse(await readJson(req));

  try {
    await setGenerationSettings(patch);
  } catch (err) {
    // setGenerationSettings only throws on validation it owns.
    throw badRequest(err instanceof Error ? err.message : 'Invalid settings');
  }

  return NextResponse.json(await getConnectionStatus());
});
