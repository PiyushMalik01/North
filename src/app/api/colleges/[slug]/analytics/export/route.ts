import { z } from 'zod';
import { route } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';
import { collegeIdOf } from '@/lib/broadcasts/service';
import { cohortRows } from '@/lib/colleges/analytics';
import { placementRows } from '@/lib/colleges/placements';
import { toCsv } from '@/lib/colleges/csv';

export const dynamic = 'force-dynamic';

const query = z.object({ kind: z.enum(['cohort', 'placements']) });

const COHORT = ['name', 'email', 'branch', 'skillsProven', 'testsTaken', 'testsPassed', 'passRate', 'readiness', 'lastActive'];
const PLACEMENTS = ['session', 'company', 'role', 'type', 'noticeDate', 'ctcLPA', 'stipendPerMonth', 'eligibleBranches', 'cgpaCutoff', 'selected'];

/**
 * CSV for the placement cell. The cohort file names students, so it is for the
 * college's admins and platform admins only, and every download is logged.
 */
export const GET = route(async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
  const slug = (await ctx.params).slug;
  const collegeId = await collegeIdOf(slug);
  const { kind } = query.parse({ kind: new URL(req.url).searchParams.get('kind') });
  const { user } = await requireCollegeRole(
    collegeId,
    kind === 'cohort' ? ['COLLEGE_ADMIN'] : ['COLLEGE_ADMIN', 'TEACHER', 'STUDENT', 'CLUB_OWNER']
  );
  await enforce(`college-export:${user.id}`, 10, 60_000);

  let csv: string;
  if (kind === 'cohort') {
    const rows = await cohortRows(collegeId);
    csv = toCsv(
      rows.map((r) => ({
        ...r,
        passRate: r.testsTaken ? Math.round((r.testsPassed / r.testsTaken) * 100) : null,
        lastActive: r.lastActive?.slice(0, 10) ?? null,
      })),
      COHORT
    );
  } else {
    csv = toCsv(await placementRows(collegeId), PLACEMENTS);
  }
  await prisma.activityLog.create({ data: { userId: user.id, action: 'college.analytics.export', details: { collegeId, kind } } });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}-${kind}-${day}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
