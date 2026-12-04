import { forbidden, notFound } from '@/lib/api/errors';
import { requireCollegeRole } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';

/**
 * The gate for every college content route: the college by slug (404 when it
 * does not exist), then an active teacher or college admin of that college (or
 * a platform admin), and only then is the college's approval checked, so a
 * stranger learns nothing about a college that is not approved.
 */
export async function requireCollegeStaff(slug: string, write: boolean) {
  const college = await prisma.college.findUnique({
    where: { slug: slug.slice(0, 100) },
    select: { id: true, status: true },
  });
  if (!college) throw notFound('College not found');
  const { user } = await requireCollegeRole(college.id, ['TEACHER', 'COLLEGE_ADMIN']);
  if (college.status !== 'APPROVED') throw forbidden('This college is not approved yet.');
  if (write) await enforce(`college-content:${user.id}`, 30, 60_000);
  return { user, collegeId: college.id };
}

/** A college's papers are always college exams: the client's `source` is replaced, not trusted. */
export const asCollegeExam = (raw: unknown): unknown =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? { ...raw, source: 'COLLEGE_EXAM' } : raw;
