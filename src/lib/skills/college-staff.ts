import { HttpError, badRequest, forbidden, notFound } from '@/lib/api/errors';
import { requireCollegeRole, requireUser } from '@/lib/api/guard';
import { enforce } from '@/lib/api/rate-limit';
import { prisma } from '@/lib/prisma';

/**
 * The gate for every college content route. Signed out is always 401. Then the
 * college by slug (404 when it does not exist). Someone who is not active staff
 * of it gets 404 while it is not approved (nobody outside learns that a pending
 * or rejected college exists) and 403 once it is (the catalogue is public).
 * Staff of a college that is not approved get 403.
 */
export async function requireCollegeStaff(slug: string, write: boolean) {
  const user = await requireUser();
  const college = await prisma.college.findUnique({
    where: { slug: slug.slice(0, 100) },
    select: { id: true, slug: true, status: true },
  });
  if (!college) throw notFound('College not found');
  try {
    await requireCollegeRole(college.id, ['TEACHER', 'COLLEGE_ADMIN']);
  } catch (err) {
    if (err instanceof HttpError && err.status === 403 && college.status !== 'APPROVED') {
      throw notFound('College not found');
    }
    throw err;
  }
  if (college.status !== 'APPROVED') throw forbidden('This college is not approved yet.');
  if (write) await enforce(`college-content:${user.id}`, 30, 60_000);
  return { user, college };
}

/**
 * The stored slug of a college's tree or paper: `<college slug>-<typed>`. A
 * college can then only collide with its own content, and never take a slug the
 * platform may need.
 */
export function namespacedSlug(collegeSlug: string, typed: string, max: number): string {
  const room = max - collegeSlug.length - 1;
  if (room < 1) throw badRequest('This college name is too long to create content with.');
  if (typed.length > room) throw badRequest(`Use a shorter slug: at most ${room} characters.`);
  return `${collegeSlug}-${typed}`;
}

/** A college's papers are always college exams: the client's `source` is replaced, not trusted. */
export const asCollegeExam = (raw: unknown): unknown =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? { ...raw, source: 'COLLEGE_EXAM' } : raw;
