/**
 * The student report: what a learner has proven, read through the existing
 * services and tables only. It feeds the public profile, the resume and
 * recruiter search, so all three show the same numbers. Never carries email.
 */
import { prisma } from '@/lib/prisma';
import { levelFromXp, rankFromXp } from '@/lib/progress/shared';
import { findChallenge } from '@/lib/grader/testbank';
import type { AvatarDescription } from '@/lib/avatar/parts';

export interface ProvenSkill {
  slug: string;
  name: string;
  /** Best passing score, percent. */
  score: number;
  passedAt: string;
}

export interface CodeProof {
  challengeId: string;
  title: string;
  language: string | null;
  passedAt: string;
}

export interface StudentReport {
  /** Null until the learner picks a handle. */
  username: string | null;
  name: string;
  college: string | null;
  year: number | null;
  bio: string | null;
  branch: string | null;
  avatar: AvatarDescription | null;
  xp: number;
  level: number;
  rank: string;
  streak: number;
  skills: ProvenSkill[];
  code: CodeProof[];
  memberSince: string;
  publicProfile: boolean;
  recruiterVisible: boolean;
}

/** The report for a username, or null when there is no such handle. Consent is checked by the caller. */
export async function readReportByUsername(
  username: string
): Promise<{ userId: string; report: StudentReport } | null> {
  const profile = await prisma.userProfile.findUnique({
    where: { username },
    select: { userId: true },
  });
  if (!profile) return null;
  const report = await readReport(profile.userId);
  return report ? { userId: profile.userId, report } : null;
}

/** The report a stranger may see: only when the learner switched the public profile on. */
export async function readPublicReport(username: string): Promise<StudentReport | null> {
  const found = await readReportByUsername(username);
  return found?.report.publicProfile ? found.report : null;
}

export async function readReport(userId: string): Promise<StudentReport | null> {
  const [user, results, passes] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        college: true,
        year: true,
        bio: true,
        status: true,
        createdAt: true,
        profile: {
          select: {
            username: true,
            branch: true,
            avatar: true,
            xp: true,
            rank: true,
            dayStreak: true,
            publicProfile: true,
            recruiterVisible: true,
          },
        },
      },
    }),
    prisma.assessmentResult.findMany({
      // A college's own nodes stay inside the college: the public report lists platform trees only.
      where: { userId, passed: true, assessment: { type: 'SKILL', skill: { tree: { ownerType: 'PLATFORM' } } } },
      select: {
        score: true,
        maxScore: true,
        completedAt: true,
        assessment: { select: { skill: { select: { slug: true, name: true } } } },
      },
      orderBy: { completedAt: 'desc' },
    }),
    prisma.codeSubmission.findMany({
      where: { userId, passed: true },
      select: { challengeId: true, language: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);
  if (!user?.profile || user.status !== 'ACTIVE') return null;

  const firstPass = new Map<string, CodeProof>();
  for (const p of passes) {
    if (firstPass.has(p.challengeId)) continue;
    const challenge = findChallenge(p.challengeId);
    firstPass.set(p.challengeId, {
      challengeId: p.challengeId,
      title: challenge?.title ?? p.challengeId,
      language: p.language,
      passedAt: p.createdAt.toISOString(),
    });
  }

  const xp = user.profile.xp;
  return {
    username: user.profile.username,
    name: user.name?.trim() || user.profile.username || 'A North learner',
    college: user.college,
    year: user.year,
    bio: user.bio,
    branch: user.profile.branch,
    avatar: (user.profile.avatar as AvatarDescription | null) ?? null,
    xp,
    level: levelFromXp(xp),
    rank: user.profile.rank || rankFromXp(xp),
    streak: user.profile.dayStreak,
    // A result always belongs to a node test; the type allows the tree and branch targets too.
    skills: results.flatMap((r) =>
      r.assessment.skill
        ? [
            {
              slug: r.assessment.skill.slug,
              name: r.assessment.skill.name,
              score: r.maxScore > 0 ? Math.floor((r.score / r.maxScore) * 100) : 0,
              passedAt: r.completedAt.toISOString(),
            },
          ]
        : []
    ),
    code: [...firstPass.values()].reverse(),
    memberSince: user.createdAt.toISOString(),
    publicProfile: user.profile.publicProfile,
    recruiterVisible: user.profile.recruiterVisible,
  };
}
