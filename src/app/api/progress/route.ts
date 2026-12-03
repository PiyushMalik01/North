import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { currentUser, requireUser } from '@/lib/api/guard';
import { route, readJson, notFound, badRequest } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import {
  MATERIAL_XP,
  applyActivity,
  ensureProfile,
  readProgress,
} from '@/lib/progress/service';
import { EMPTY_PROGRESS } from '@/lib/progress/shared';

export const dynamic = 'force-dynamic';

/**
 * XP amounts are never accepted from the client. `toggleMaterial` awards a fixed
 * constant and `completeCourse` awards `Course.xp` read from the database, only
 * after verifying that every material in the course is actually complete.
 */
const mutateSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('toggleMaterial'), materialId: z.string().min(1).max(64) }),
  z.object({ op: z.literal('completeCourse'), courseId: z.string().min(1).max(64) }),
]);

export const GET = route(async () => {
  const user = await currentUser();
  // Anonymous visitors get a real zero, not a fabricated starting state.
  if (!user) return NextResponse.json(EMPTY_PROGRESS);
  return NextResponse.json(await readProgress(user.id));
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`progress:${user.id}`, 120, 60_000);

  const body = mutateSchema.parse(await readJson(req));

  if (body.op === 'toggleMaterial') {
    const material = await prisma.material.findUnique({
      where: { id: body.materialId },
      select: { id: true, courseId: true },
    });
    if (!material) throw notFound('Material not found');

    await prisma.$transaction(async (tx) => {
      await ensureProfile(tx, user.id);
      const existing = await tx.userMaterialProgress.findUnique({
        where: { userId_materialId: { userId: user.id, materialId: material.id } },
        select: { id: true },
      });

      if (existing) {
        await tx.userMaterialProgress.delete({ where: { id: existing.id } });
        await applyActivity(tx, user.id, {
          action: 'material.uncompleted',
          xp: -MATERIAL_XP,
          details: { materialId: material.id, courseId: material.courseId },
        });
      } else {
        await tx.userMaterialProgress.create({
          data: { userId: user.id, materialId: material.id },
        });
        await applyActivity(tx, user.id, {
          action: 'material.completed',
          xp: MATERIAL_XP,
          details: { materialId: material.id, courseId: material.courseId },
        });
      }
    });

    return NextResponse.json({ ok: true, ...(await readProgress(user.id)) });
  }

  // completeCourse
  const course = await prisma.course.findUnique({
    where: { id: body.courseId },
    select: { id: true, xp: true, title: true, materials: { select: { id: true } } },
  });
  if (!course) throw notFound('Course not found');

  const materialIds = course.materials.map((m) => m.id);
  if (materialIds.length === 0) throw badRequest('This course has no material to finish yet.');

  // Check and write under the learner's lock (taken by ensureProfile), so a lesson
  // un-ticked a moment ago cannot slip past and two completions cannot both pay.
  await prisma.$transaction(async (tx) => {
    await ensureProfile(tx, user.id);
    const alreadyDone = await tx.userCourseProgress.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { id: true },
    });
    // Idempotent: completing twice must not award twice.
    if (alreadyDone) return;
    const done = await tx.userMaterialProgress.count({
      where: { userId: user.id, materialId: { in: materialIds } },
    });
    if (done < materialIds.length) {
      throw badRequest('Finish every material in this course first.');
    }
    await tx.userCourseProgress.create({ data: { userId: user.id, courseId: course.id } });
    await applyActivity(tx, user.id, {
      action: 'course.completed',
      xp: course.xp,
      details: { courseId: course.id, title: course.title },
    });
  });

  return NextResponse.json({ ok: true, ...(await readProgress(user.id)) });
});
