import { prisma } from '@/lib/prisma';
import { READINESS_BANDS, band, readiness } from './readiness';

const MAX_MEMBERS = 5000;
const ACTIVE_DAYS = 14;

export interface StudentRow {
  userId: string;
  name: string;
  email: string;
  branch: string | null;
  skillsProven: number;
  testsTaken: number;
  testsPassed: number;
  readiness: number | null;
  lastActive: string | null;
}

/** Every verified student of the college with their progress numbers. */
export async function cohortRows(collegeId: string): Promise<StudentRow[]> {
  const members = await prisma.collegeMember.findMany({
    where: { collegeId, status: 'ACTIVE', role: { in: ['STUDENT', 'CLUB_OWNER'] } },
    orderBy: { userId: 'asc' },
    take: MAX_MEMBERS,
    select: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          profile: {
            select: {
              branch: true,
              depth: true,
              execution: true,
              consistency: true,
              clarity: true,
              collaboration: true,
              attributesAt: true,
            },
          },
        },
      },
    },
  });
  const ids = members.map((m) => m.user.id);
  if (ids.length === 0) return [];
  const [proven, attempts, last] = await Promise.all([
    prisma.userSkillProgress.groupBy({
      by: ['userId'],
      where: { userId: { in: ids }, status: { in: ['COMPLETED', 'REINFORCED'] } },
      _count: { _all: true },
    }),
    prisma.assessmentAttempt.groupBy({
      by: ['userId', 'passed'],
      where: { userId: { in: ids }, status: 'GRADED', assessment: { type: 'SKILL' } },
      _count: { _all: true },
    }),
    prisma.activityLog.groupBy({ by: ['userId'], where: { userId: { in: ids } }, _max: { createdAt: true } }),
  ]);
  const provenBy = new Map(proven.map((p) => [p.userId, p._count._all]));
  const lastBy = new Map(last.map((l) => [l.userId, l._max.createdAt]));
  const taken = new Map<string, number>();
  const passed = new Map<string, number>();
  for (const a of attempts) {
    taken.set(a.userId, (taken.get(a.userId) ?? 0) + a._count._all);
    if (a.passed) passed.set(a.userId, (passed.get(a.userId) ?? 0) + a._count._all);
  }
  return members.map(({ user }) => ({
    userId: user.id,
    name: user.name ?? user.email,
    email: user.email,
    branch: user.profile?.branch ?? null,
    skillsProven: provenBy.get(user.id) ?? 0,
    testsTaken: taken.get(user.id) ?? 0,
    testsPassed: passed.get(user.id) ?? 0,
    readiness: readiness(user.profile),
    lastActive: lastBy.get(user.id)?.toISOString() ?? null,
  }));
}

/** The cohort as numbers a placement cell reads at a glance. */
export async function cohortSummary(collegeId: string) {
  const rows = await cohortRows(collegeId);
  const since = Date.now() - ACTIVE_DAYS * 86_400_000;
  const scored = rows.filter((r) => r.readiness !== null) as (StudentRow & { readiness: number })[];
  const taken = rows.reduce((n, r) => n + r.testsTaken, 0);
  const passedTests = rows.reduce((n, r) => n + r.testsPassed, 0);
  const bands = READINESS_BANDS.map((b) => ({ label: b.label, count: 0 }));
  for (const r of scored) bands[band(r.readiness)].count++;

  const branches = new Map<string, { students: number; readinessSum: number; scored: number; proven: number }>();
  for (const r of rows) {
    const key = r.branch?.trim() || 'Not set';
    const b = branches.get(key) ?? { students: 0, readinessSum: 0, scored: 0, proven: 0 };
    b.students++;
    b.proven += r.skillsProven;
    if (r.readiness !== null) {
      b.readinessSum += r.readiness;
      b.scored++;
    }
    branches.set(key, b);
  }

  const ids = rows.map((r) => r.userId);
  const topSkills = ids.length
    ? await prisma.userSkillProgress.groupBy({
        by: ['skillId'],
        where: { userId: { in: ids }, status: { in: ['COMPLETED', 'REINFORCED'] } },
        _count: { _all: true },
        orderBy: { _count: { skillId: 'desc' } },
        take: 8,
      })
    : [];
  const names = await prisma.skillNode.findMany({ where: { id: { in: topSkills.map((s) => s.skillId) } }, select: { id: true, name: true } });
  const nameOf = new Map(names.map((n) => [n.id, n.name]));

  return {
    students: rows.length,
    activeRecently: rows.filter((r) => r.lastActive && Date.parse(r.lastActive) >= since).length,
    activeDays: ACTIVE_DAYS,
    averageReadiness: scored.length ? Math.round(scored.reduce((n, r) => n + r.readiness, 0) / scored.length) : null,
    scoredStudents: scored.length,
    readinessBands: bands,
    testsTaken: taken,
    testsPassed: passedTests,
    passRate: taken ? Math.round((passedTests / taken) * 100) : null,
    skillsProven: rows.reduce((n, r) => n + r.skillsProven, 0),
    byBranch: [...branches.entries()]
      .map(([branch, b]) => ({
        branch,
        students: b.students,
        averageReadiness: b.scored ? Math.round(b.readinessSum / b.scored) : null,
        skillsPerStudent: Math.round((b.proven / b.students) * 10) / 10,
      }))
      .sort((a, b) => b.students - a.students),
    topSkills: topSkills.map((s) => ({ skill: nameOf.get(s.skillId) ?? 'Retired skill', students: s._count._all })),
  };
}
