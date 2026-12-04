import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AcademicResourceKind, PrismaClient } from '@prisma/client';
import { log } from './context';

/**
 * A college's own subjects for years 1 to 3 and links to their study material:
 * syllabus, notes, slides, past exam papers, tutorials, books and lab manuals.
 *
 * For Thapar this is the public student-run index at myherupa.com, whose
 * material lives on Google Drive. North stores the links only and never
 * re-hosts a file. Re-running replaces the college's subjects with the file's.
 */

/** [kind, title, exam, examYear, url] */
type Row = [AcademicResourceKind, string, string | null, number | null, string];
interface Subject {
  slug: string;
  code: string | null;
  name: string;
  year: number;
  semester: number | null;
  branches: string[];
  electiveType: string | null;
  sourceUrl: string | null;
  resources: Row[];
}

export async function seedAcademics(
  prisma: PrismaClient,
  collegeId: string,
  file: string
): Promise<void> {
  const data = JSON.parse(readFileSync(join(__dirname, 'data', file), 'utf8')) as {
    subjects: Subject[];
  };
  let links = 0;
  await prisma.$transaction(
    async (tx) => {
      await tx.academicSubject.deleteMany({ where: { collegeId } });
      for (const s of data.subjects) {
        const subject = await tx.academicSubject.create({
          data: {
            collegeId,
            slug: s.slug,
            code: s.code,
            name: s.name,
            year: s.year,
            semester: s.semester,
            branches: s.branches,
            electiveType: s.electiveType,
            sourceUrl: s.sourceUrl,
          },
          select: { id: true },
        });
        await tx.academicResource.createMany({
          data: s.resources.map(([kind, title, exam, examYear, url], i) => ({
            subjectId: subject.id,
            kind,
            title,
            exam,
            examYear,
            url,
            sortOrder: i,
          })),
        });
        links += s.resources.length;
      }
    },
    { timeout: 180_000 }
  );
  log(`academics: ${data.subjects.length} subjects, ${links} study links`);
}
