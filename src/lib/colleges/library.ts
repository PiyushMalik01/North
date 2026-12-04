import type { AcademicResourceKind } from '@prisma/client';
import { prisma } from '@/lib/prisma';

/** The order a student reaches for material, and the plain name for each kind. */
export const KIND_ORDER: AcademicResourceKind[] = [
  'SYLLABUS',
  'PYQ',
  'NOTES',
  'SLIDES',
  'TUTORIAL',
  'SOLUTION',
  'BOOK',
  'LAB',
  'ASSIGNMENT',
  'QUIZ',
  'PLAYLIST',
  'COURSE_SITE',
  'OTHER',
];

export interface LibrarySubject {
  id: string;
  slug: string;
  code: string | null;
  name: string;
  year: number;
  semester: number | null;
  branches: string[];
  counts: Partial<Record<AcademicResourceKind, number>>;
}

/** Every subject the college has, with how many links of each kind. */
export async function listSubjects(collegeId: string): Promise<LibrarySubject[]> {
  const [subjects, counts] = await Promise.all([
    prisma.academicSubject.findMany({
      where: { collegeId },
      orderBy: [{ year: 'asc' }, { semester: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        slug: true,
        code: true,
        name: true,
        year: true,
        semester: true,
        branches: true,
      },
      take: 1000,
    }),
    prisma.academicResource.groupBy({
      by: ['subjectId', 'kind'],
      where: { subject: { collegeId } },
      _count: { _all: true },
    }),
  ]);
  const by = new Map<string, LibrarySubject['counts']>();
  for (const c of counts) {
    const m = by.get(c.subjectId) ?? {};
    m[c.kind] = c._count._all;
    by.set(c.subjectId, m);
  }
  return subjects.map((s) => ({ ...s, counts: by.get(s.id) ?? {} }));
}

/** One subject and all its links, grouped by kind in KIND_ORDER. */
export async function getSubject(collegeId: string, slug: string) {
  const s = await prisma.academicSubject.findUnique({
    where: { collegeId_slug: { collegeId, slug } },
    select: {
      id: true,
      slug: true,
      code: true,
      name: true,
      year: true,
      semester: true,
      branches: true,
      electiveType: true,
      sourceUrl: true,
      resources: {
        orderBy: [{ sortOrder: 'asc' }],
        select: { id: true, kind: true, title: true, exam: true, examYear: true, url: true },
        take: 2000,
      },
    },
  });
  if (!s) return null;
  const { resources, ...subject } = s;
  const groups = KIND_ORDER.map((kind) => ({
    kind,
    items: resources.filter((r) => r.kind === kind),
  })).filter((g) => g.items.length > 0);
  return { subject, groups };
}
