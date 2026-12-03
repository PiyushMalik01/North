import { NextResponse } from 'next/server';

import { requireAdmin } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { mutateSkills, readAdminTrees } from '@/lib/skills/admin';
import { adminSkillMutation } from '@/lib/skills/admin-schemas';

export const dynamic = 'force-dynamic';

/** Every tree and node, including unpublished trees and retired nodes. */
export const GET = route(async () => {
  await requireAdmin();
  return NextResponse.json({ ok: true, trees: await readAdminTrees() });
});

/** One change to the skill tree. The reply is the whole tree set, re-read. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  await enforce(`admin-skills:${admin.id}`, 240, 60_000);

  const mutation = adminSkillMutation.parse(await readJson(req));
  const id = await mutateSkills(mutation);
  return NextResponse.json({ ok: true, id, trees: await readAdminTrees() });
});
