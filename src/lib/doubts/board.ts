import { prisma } from '@/lib/prisma';
import type { Viewer } from '@/lib/doubts/access';
import { notFound } from '@/lib/api/errors';

/** Top 25 teachers and college admins of a college by mentor points. Visible to its members. */
export async function mentorBoard(viewer: Viewer, collegeId: string) {
  if (viewer.role !== 'ADMIN') {
    const m = await prisma.collegeMember.findUnique({ where: { userId: viewer.id } });
    if (m?.collegeId !== collegeId || m.status !== 'ACTIVE') throw notFound('College not found');
  }
  const members = await prisma.collegeMember.findMany({
    where: { collegeId, status: 'ACTIVE', role: { in: ['TEACHER', 'COLLEGE_ADMIN'] } },
    select: { user: { select: { id: true, name: true, image: true, profile: { select: { mentorPoints: true } } } } },
  });
  const counts = await prisma.doubtAnswer.groupBy({
    by: ['authorId'],
    where: { helpfulAt: { not: null }, doubt: { collegeId }, authorId: { in: members.map((m) => m.user.id) } },
    _count: { _all: true },
  });
  const helpful = new Map(counts.map((c) => [c.authorId, c._count._all]));
  return members
    .map(({ user }) => ({
      id: user.id, name: user.name, image: user.image,
      mentorPoints: user.profile?.mentorPoints ?? 0,
      helpfulCount: helpful.get(user.id) ?? 0,
    }))
    .sort((a, b) => b.mentorPoints - a.mentorPoints || (a.name ?? '').localeCompare(b.name ?? '') || a.id.localeCompare(b.id))
    .slice(0, 25);
}
