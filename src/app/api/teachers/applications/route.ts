import { NextResponse } from 'next/server';
import { readJson, route } from '@/lib/api/errors';
import { requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { applyToTeach, listApplications } from '@/lib/colleges/teachers';
import { applicationsQuery, applySchema } from '@/lib/colleges/membership-schemas';

export const dynamic = 'force-dynamic';

/** Apply to teach, in your college or (with no `collegeId`) on North. */
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const body = applySchema.parse(await readJson(req));
  await enforce(`teacher-apply:${user.id}`, 3, 24 * 60 * 60 * 1000);
  const application = await applyToTeach(user.id, body);
  return NextResponse.json({ ok: true, application }, { status: 201 });
});

/** Pending applications the caller may decide. */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const { collegeId } = applicationsQuery.parse({
    collegeId: new URL(req.url).searchParams.get('collegeId') ?? undefined,
  });
  return NextResponse.json({ items: await listApplications(user.id, collegeId) });
});
