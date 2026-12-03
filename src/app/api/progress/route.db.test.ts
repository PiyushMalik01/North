import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET, POST } from './route';
import { NO_PARAMS, createCourse, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const post = (body: unknown) => POST(jsonRequest('/api/progress', body), NO_PARAMS);
const get = () => GET(getRequest('/api/progress'), NO_PARAMS);

describe('POST /api/progress', () => {
  it('refuses an anonymous caller', async () => {
    const course = await createCourse({ materials: 1 });
    const res = await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    expect(res.status).toBe(401);
    expect(await prisma.userMaterialProgress.count()).toBe(0);
  });

  it('awards a fixed 10 XP for a lesson and takes it back when un-ticked', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 2 });
    const materialId = course.materials[0].id;

    const ticked = await post({ op: 'toggleMaterial', materialId });
    expect(ticked.status).toBe(200);
    expect((await ticked.json()).xp).toBe(10);

    const unticked = await post({ op: 'toggleMaterial', materialId });
    expect((await unticked.json()).xp).toBe(0);
  });

  it('ignores an XP amount sent by the client', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 1 });
    const res = await post({ op: 'toggleMaterial', materialId: course.materials[0].id, xp: 99999 });
    expect((await res.json()).xp).toBe(10);
  });

  it('rejects an operation it does not know', async () => {
    signInAs(await createUser());
    const res = await post({ op: 'grantXp', amount: 5000 });
    expect(res.status).toBe(400);
  });

  it('answers 404 for a lesson that does not exist', async () => {
    signInAs(await createUser());
    const res = await post({ op: 'toggleMaterial', materialId: 'missing' });
    expect(res.status).toBe(404);
  });

  it('will not complete a course until every lesson is ticked', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 2, xp: 250 });

    await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    const early = await post({ op: 'completeCourse', courseId: course.id });
    expect(early.status).toBe(400);

    await post({ op: 'toggleMaterial', materialId: course.materials[1].id });
    const done = await post({ op: 'completeCourse', courseId: course.id });
    expect(done.status).toBe(200);
    expect((await done.json()).xp).toBe(10 + 10 + 250);
  });

  it('pays course XP only once', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 1, xp: 250 });
    await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    await post({ op: 'completeCourse', courseId: course.id });
    const again = await post({ op: 'completeCourse', courseId: course.id });
    expect((await again.json()).xp).toBe(260);
  });

  it('pays course XP once when two completions race', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 1, xp: 250 });
    await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    const both = await Promise.all([
      post({ op: 'completeCourse', courseId: course.id }),
      post({ op: 'completeCourse', courseId: course.id }),
    ]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect((await (await get()).json()).xp).toBe(260);
  });

  it("keeps one user from changing another user's progress", async () => {
    const first = await createUser();
    const second = await createUser();
    const course = await createCourse({ materials: 1 });

    signInAs(first);
    await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    signInAs(second);
    const res = await get();
    expect((await res.json()).xp).toBe(0);
  });

  it('refuses a course with no materials and pays nothing', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 0, xp: 100 });

    const res = await post({ op: 'completeCourse', courseId: course.id });

    expect(res.status).toBe(400);
    expect(await prisma.userCourseProgress.count({ where: { userId: user.id } })).toBe(0);
  });
});

describe('GET /api/progress', () => {
  it('gives an anonymous visitor a real zero', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect((await res.json()).xp).toBe(0);
  });

  it('answers a repeat completion with OK after the materials are deleted', async () => {
    const user = await createUser();
    signInAs(user);
    const course = await createCourse({ materials: 1 });
    await post({ op: 'toggleMaterial', materialId: course.materials[0].id });
    await post({ op: 'completeCourse', courseId: course.id });
    await prisma.material.deleteMany({ where: { courseId: course.id } });

    const again = await post({ op: 'completeCourse', courseId: course.id });

    expect(again.status).toBe(200);
  });
});
