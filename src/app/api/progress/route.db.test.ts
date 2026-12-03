import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { POST } from './route';
import { NO_PARAMS, createCourse, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

describe('progress: completeCourse', () => {
  it('refuses a course with no materials and pays nothing', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 0, xp: 100 });

    const res = await POST(
      jsonRequest('/api/progress', { op: 'completeCourse', courseId: course.id }),
      NO_PARAMS
    );

    expect(res.status).toBe(400);
    expect(await prisma.userCourseProgress.count({ where: { userId: user.id } })).toBe(0);
  });
});
