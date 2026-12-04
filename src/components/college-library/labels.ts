import type { AcademicResourceKind } from '@prisma/client';

/** Plain names a student would use. */
export const KIND_LABEL: Record<AcademicResourceKind, string> = {
  SYLLABUS: 'Syllabus',
  PYQ: 'Past papers',
  NOTES: 'Notes',
  SLIDES: 'Slides',
  TUTORIAL: 'Tutorials',
  SOLUTION: 'Tutorial solutions',
  BOOK: 'Books',
  LAB: 'Lab',
  ASSIGNMENT: 'Assignments',
  QUIZ: 'Quizzes',
  PLAYLIST: 'Video playlists',
  COURSE_SITE: 'Course site',
  OTHER: 'Other',
};

export const sem = (semester: number | null) =>
  semester ? `Semester ${semester}` : 'Both semesters';
