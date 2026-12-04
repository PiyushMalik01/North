import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { decideDraft } from '@/lib/papers/draft-queue';
import { decisionBody } from '@/lib/papers/draft-schemas';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  return NextResponse.json(await decideDraft(admin.id, id, decisionBody.parse(await readJson(req))));
});
