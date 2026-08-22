import { NextResponse } from 'next/server';
import { z } from 'zod';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { getFlags, resetFlags, setFlag } from '@/lib/platform/flags';
import { DEFAULT_FLAGS } from '@/lib/platform/flag-definitions';

export const dynamic = 'force-dynamic';

async function payload() {
  const values = await getFlags();
  return {
    flags: DEFAULT_FLAGS.map((f) => ({
      key: f.key,
      kind: f.kind,
      description: f.description,
      enabled: values[f.key] ?? f.enabled,
    })),
  };
}

export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json(await payload());
});

const patchSchema = z.union([
  z.object({ key: z.string().min(1).max(64), enabled: z.boolean() }),
  z.object({ reset: z.literal(true) }),
]);

export const PATCH = route(async (req: Request) => {
  await requireAdmin();
  const body = patchSchema.parse(await readJson(req));

  if ('reset' in body) await resetFlags();
  else await setFlag(body.key, body.enabled);

  return NextResponse.json(await payload());
});
