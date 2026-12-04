/**
 * Recruiter search. Only learners who switched on both the public profile and
 * recruiter visibility are ever returned, and only fields the public profile
 * already shows. Never email.
 */
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { levelFromXp } from '@/lib/progress/shared';

export const PAGE_SIZE = 20;

export const recruitQuery = z
  .object({
    skill: z
      .string()
      .regex(/^[a-z0-9-]{1,80}$/)
      .optional(),
    q: z.string().trim().max(60).optional(),
    page: z.coerce.number().int().min(0).max(50).default(0),
  })
  .strict();

export interface RecruitCard {
  username: string;
  name: string;
  college: string | null;
  year: number | null;
  level: number;
  streak: number;
  skills: { slug: string; name: string; score: number }[];
}

export interface RecruitPayload {
  results: RecruitCard[];
  hasMore: boolean;
  skills: { slug: string; name: string }[];
}

/** A college's own skill nodes are never shown to a recruiter. */
const PLATFORM_TREE = { ownerType: 'PLATFORM' } as const;

export async function searchRecruits(input: z.infer<typeof recruitQuery>): Promise<RecruitPayload> {
  const q = input.q || undefined;
  const where: Prisma.UserProfileWhereInput = {
    publicProfile: true,
    recruiterVisible: true,
    username: { not: null },
    user: {
      status: 'ACTIVE',
      ...(q && {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { college: { contains: q, mode: 'insensitive' } },
        ],
      }),
      ...(input.skill && {
        assessments: {
          some: { passed: true, assessment: { type: 'SKILL', skill: { slug: input.skill, tree: PLATFORM_TREE } } },
        },
      }),
    },
  };

  const [rows, skills] = await Promise.all([
    prisma.userProfile.findMany({
      where,
      orderBy: [{ xp: 'desc' }, { userId: 'asc' }],
      skip: input.page * PAGE_SIZE,
      take: PAGE_SIZE + 1,
      select: {
        username: true,
        xp: true,
        dayStreak: true,
        user: {
          select: {
            name: true,
            college: true,
            year: true,
            assessments: {
              where: { passed: true, assessment: { type: 'SKILL', skill: { tree: PLATFORM_TREE } } },
              select: {
                score: true,
                maxScore: true,
                assessment: { select: { skill: { select: { slug: true, name: true } } } },
              },
              orderBy: { completedAt: 'desc' },
            },
          },
        },
      },
    }),
    prisma.skillNode.findMany({ where: { tree: PLATFORM_TREE }, select: { slug: true, name: true }, orderBy: { name: 'asc' } }),
  ]);

  return {
    results: rows.slice(0, PAGE_SIZE).map((r) => ({
      username: r.username as string,
      name: r.user.name?.trim() || (r.username as string),
      college: r.user.college,
      year: r.user.year,
      level: levelFromXp(r.xp),
      streak: r.dayStreak,
      // A result always belongs to a node test; the type allows the tree and branch targets too.
      skills: r.user.assessments.flatMap((a) =>
        a.assessment.skill
          ? [
              {
                slug: a.assessment.skill.slug,
                name: a.assessment.skill.name,
                score: a.maxScore > 0 ? Math.floor((a.score / a.maxScore) * 100) : 0,
              },
            ]
          : []
      ),
    })),
    hasMore: rows.length > PAGE_SIZE,
    skills,
  };
}
