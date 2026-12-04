import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api/errors';
import { resolveAvatar } from '@/lib/avatar/parts';
import { displayStreak, levelFromXp, xpIntoLevel } from '@/lib/progress/service';
import { refreshAttributes } from '@/lib/progress/attributes';

/** The profile shape shared by `GET /api/profile` and the settings page, so the
 *  two can never disagree about what a profile is. */
export interface UserProfileView {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  bio: string | null;
  college: string | null;
  year: number | null;
  joinedAt: string;
  xp: number;
  level: number;
  xpIntoLevel: number;
  rank: string;
  streakDays: number;
  goal: string | null;
  interests: string[];
  personalityType: string | null;
  personalitySummary: string | null;
  onboardingCompleted: boolean;
  leaderboardOptIn: boolean;
  /** Play answer windows are tripled. */
  calmMode: boolean;
  location: string | null;
  gender: string | null;
  pronouns: string | null;
  branch: string | null;
  weeklyHours: number | null;
  /** Part name to option id, or null when the student has not built one. */
  avatar: Record<string, string> | null;
  attributes: {
    depth: number;
    execution: number;
    consistency: number;
    collaboration: number;
    clarity: number;
  };
  counts: { coursesCompleted: number; materialsCompleted: number; posts: number };
}

export async function loadProfile(userId: string): Promise<UserProfileView> {
  await refreshAttributes(userId, new Date());
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      bio: true,
      college: true,
      year: true,
      createdAt: true,
      profile: {
        select: {
          xp: true,
          rank: true,
          dayStreak: true,
          streakFreezes: true,
          lastActiveDate: true,
          goal: true,
          interests: true,
          personalityType: true,
          personalitySummary: true,
          onboardingCompleted: true,
          leaderboardOptIn: true,
          calmMode: true,
          location: true,
          gender: true,
          pronouns: true,
          branch: true,
          weeklyHours: true,
          avatar: true,
          depth: true,
          execution: true,
          consistency: true,
          collaboration: true,
          clarity: true,
        },
      },
      _count: { select: { courseProgress: true, materialProgress: true, posts: true } },
    },
  });
  if (!user) throw notFound('Profile not found');

  const xp = user.profile?.xp ?? 0;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    bio: user.bio,
    college: user.college,
    year: user.year,
    joinedAt: user.createdAt.toISOString(),
    xp,
    level: levelFromXp(xp),
    xpIntoLevel: xpIntoLevel(xp),
    rank: user.profile?.rank ?? 'Newcomer',
    streakDays: user.profile
      ? displayStreak(
          {
            streak: user.profile.dayStreak,
            freezes: user.profile.streakFreezes,
            lastActive: user.profile.lastActiveDate,
          },
          new Date()
        )
      : 0,
    goal: user.profile?.goal ?? null,
    interests: user.profile?.interests ?? [],
    personalityType: user.profile?.personalityType ?? null,
    personalitySummary: user.profile?.personalitySummary ?? null,
    onboardingCompleted: user.profile?.onboardingCompleted ?? false,
    leaderboardOptIn: user.profile?.leaderboardOptIn ?? false,
    calmMode: user.profile?.calmMode ?? false,
    location: user.profile?.location ?? null,
    gender: user.profile?.gender ?? null,
    pronouns: user.profile?.pronouns ?? null,
    branch: user.profile?.branch ?? null,
    weeklyHours: user.profile?.weeklyHours ?? null,
    avatar: user.profile?.avatar ? resolveAvatar(user.profile.avatar) : null,
    attributes: {
      depth: user.profile?.depth ?? 0,
      execution: user.profile?.execution ?? 0,
      consistency: user.profile?.consistency ?? 0,
      collaboration: user.profile?.collaboration ?? 0,
      clarity: user.profile?.clarity ?? 0,
    },
    counts: {
      coursesCompleted: user._count.courseProgress,
      materialsCompleted: user._count.materialProgress,
      posts: user._count.posts,
    },
  };
}
