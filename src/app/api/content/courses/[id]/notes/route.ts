import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { notFound, route } from '@/lib/api/errors';
import { callerKey, enforce } from '@/lib/api/rate-limit';

type Ctx = { params: Promise<{ id: string }> };

/** A catalog course's study notes. Public like the rest of the catalog; read one course at a time. */
export const GET = route<Ctx>(async (req, { params }) => {
  await enforce(`course-notes:${callerKey(req)}`, 120, 60_000);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(id)) throw notFound();
  const course = await prisma.course.findUnique({ where: { id }, select: { notes: true } });
  if (!course) throw notFound();
  return NextResponse.json(
    { notes: course.notes },
    { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } }
  );
});
