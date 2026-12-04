import { describe, expect, it, vi } from 'vitest';
import { GET, POST } from './route';
import { DELETE } from './[id]/route';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const post = (body: unknown) => POST(jsonRequest('/api/admin/announcements', body), NO_PARAMS);
const del = (id: string) =>
  DELETE(new Request(`http://localhost/api/admin/announcements/${id}`, { method: 'DELETE' }), {
    params: Promise.resolve({ id }),
  });

describe('/api/admin/announcements', () => {
  it('refuses a student and a teacher', async () => {
    signInAs(await createUser());
    expect((await post({ title: 'x' })).status).toBe(403);
    signInAs(await createUser('TEACHER'));
    expect(
      (await GET(new Request('http://localhost/api/admin/announcements'), NO_PARAMS)).status
    ).toBe(403);
  });

  it('publishes, lists with read counts, and withdraws', async () => {
    const admin = await createUser('ADMIN');
    signInAs(admin);
    const res = await post({ kind: 'EVENT', title: 'Hack night', body: 'Friday', link: '/flare' });
    expect(res.status).toBe(201);
    const { id } = await res.json();

    const learner = await createUser();
    await prisma.announcementRead.create({ data: { userId: learner.id, announcementId: id } });

    const list = await (
      await GET(new Request('http://localhost/api/admin/announcements'), NO_PARAMS)
    ).json();
    expect(list.items[0]).toMatchObject({
      id,
      kind: 'EVENT',
      reads: 1,
      author: admin.name,
      link: '/flare',
    });

    expect((await del(id)).status).toBe(200);
    expect(await prisma.announcementRead.count()).toBe(0);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await del(id)).status).toBe(404);
  });

  it('refuses an outside link, an empty title and unknown fields', async () => {
    signInAs(await createUser('ADMIN'));
    expect((await post({ title: 'x', link: 'https://evil.example' })).status).toBe(400);
    expect((await post({ title: 'x', link: '//evil.example' })).status).toBe(400);
    expect((await post({ title: '   ' })).status).toBe(400);
    expect((await post({ title: 'x', createdById: 'someone' })).status).toBe(400);
  });
});
