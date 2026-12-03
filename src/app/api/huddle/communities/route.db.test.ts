import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET, POST } from './route';
import { GET as getMe } from '../me/route';
import { DELETE as leave, POST as join } from './[slug]/membership/route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const create = (body: unknown) => POST(jsonRequest('/api/huddle/communities', body), NO_PARAMS);
const list = async (q = '') =>
  (await (await GET(getRequest(`/api/huddle/communities${q}`), NO_PARAMS)).json()) as {
    slug: string;
    joined: boolean;
    owned: boolean;
    college: string | null;
  }[];
const member = (slug: string, method: 'POST' | 'DELETE') =>
  (method === 'POST' ? join : leave)(new Request(`http://localhost/x/${slug}/membership`, { method }), {
    params: Promise.resolve({ slug }),
  });

describe('communities', () => {
  it('needs a session', async () => {
    signOut();
    expect((await create({ name: 'Rust Club', description: 'x' })).status).toBe(401);
    expect((await GET(getRequest('/api/huddle/communities'), NO_PARAMS)).status).toBe(401);
    expect((await member('any', 'POST')).status).toBe(401);
  });

  it('creates a community the caller owns and has joined', async () => {
    const me = await createUser();
    signInAs(me);
    const res = await create({ name: '  Rust Club ', description: 'Borrow checker help' });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ slug: 'rust-club', name: 'Rust Club', owned: true, joined: true, college: null });
    const row = await prisma.community.findUniqueOrThrow({ where: { slug: 'rust-club' } });
    expect(row.ownerId).toBe(me.id);
    expect(await prisma.membership.count({ where: { communityId: row.id, userId: me.id } })).toBe(1);
  });

  it('adds a suffix when the slug is taken and answers 409 for the same name', async () => {
    signInAs(await createUser());
    await create({ name: 'Data Science', description: 'a' });
    const res = await create({ name: 'Data-Science', description: 'b' });
    expect((await res.json()).slug).toMatch(/^data-science-[a-z0-9]{1,4}$/);

    expect((await create({ name: 'data  SCIENCE', description: 'c' })).status).toBe(409);
    expect((await create({ name: 'datascience', description: 'c' })).status).toBe(409);
  });

  it('copies the college, or refuses when the profile has none', async () => {
    const me = await createUser();
    signInAs(me);
    expect((await create({ name: 'Campus One', description: 'a', forCollege: true })).status).toBe(400);

    await prisma.user.update({ where: { id: me.id }, data: { college: 'IIT Delhi' } });
    const res = await create({ name: 'Campus Two', description: 'a', forCollege: true });
    expect((await res.json()).college).toBe('IIT Delhi');
  });

  it('allows three creations a day', async () => {
    signInAs(await createUser());
    for (const name of ['Alpha one', 'Beta two', 'Gamma three']) {
      expect((await create({ name, description: 'a' })).status).toBe(201);
    }
    expect((await create({ name: 'Delta four', description: 'a' })).status).toBe(429);
  });

  it('searches name and description, joined first', async () => {
    const me = await createUser();
    const other = await createUser();
    await prisma.community.createMany({
      data: [
        { slug: 'q-big', name: 'Quasar Big', description: 'x' },
        { slug: 'q-mine', name: 'Quasar Mine', description: 'x' },
        { slug: 'q-desc', name: 'Other', description: 'about QUASAR things' },
        { slug: 'q-none', name: 'Unrelated', description: 'x' },
      ],
    });
    const big = await prisma.community.findUniqueOrThrow({ where: { slug: 'q-big' } });
    const mine = await prisma.community.findUniqueOrThrow({ where: { slug: 'q-mine' } });
    await prisma.membership.create({ data: { userId: other.id, communityId: big.id } });
    await prisma.membership.create({ data: { userId: me.id, communityId: mine.id } });

    signInAs(me);
    expect((await list('?q=%20quasar%20')).map((c) => c.slug)).toEqual(['q-mine', 'q-big', 'q-desc']);
    expect((await list('?q=nothing-like-this')).length).toBe(0);
    expect((await GET(getRequest(`/api/huddle/communities?q=${'a'.repeat(51)}`), NO_PARAMS)).status).toBe(400);
  });

  it('joins and leaves through the membership route', async () => {
    const owner = await createUser();
    signInAs(owner);
    await create({ name: 'Open Room', description: 'a' });

    const me = await createUser();
    signInAs(me);
    const joinedNow = async () => (await list()).find((c) => c.slug === 'open-room')?.joined;
    expect((await member('open-room', 'POST')).status).toBe(204);
    expect(await joinedNow()).toBe(true);
    expect((await list()).find((c) => c.slug === 'open-room')?.owned).toBe(false);
    expect((await member('open-room', 'DELETE')).status).toBe(204);
    expect(await joinedNow()).toBe(false);
    expect((await member('nope', 'POST')).status).toBe(404);
  });

  it('answers two simultaneous creates of one name with one 201 and one 409', async () => {
    signInAs(await createUser());
    const results = await Promise.all([
      create({ name: 'Race Room', description: 'a' }),
      create({ name: 'race  room', description: 'b' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.community.count({ where: { name: { in: ['Race Room', 'race  room'] } } })).toBe(1);
  });

  it('treats % and _ in a search as plain characters', async () => {
    signInAs(await createUser());
    await prisma.community.createMany({
      data: [
        { slug: 'w-pct', name: 'Wild 100% Club', description: 'x' },
        { slug: 'w-plain', name: 'Wild 100 Club', description: 'x' },
        { slug: 'w-und', name: 'Snake_case Club', description: 'x' },
        { slug: 'w-space', name: 'Snake case Club', description: 'x' },
      ],
    });
    expect((await list('?q=100%25')).map((c) => c.slug)).toEqual(['w-pct']);
    expect((await list('?q=Snake_case')).map((c) => c.slug)).toEqual(['w-und']);
  });

  it('needs a session to leave a community', async () => {
    signOut();
    expect((await member('any', 'DELETE')).status).toBe(401);
  });

  it('returns the caller college from /api/huddle/me', async () => {
    const me = await createUser();
    signInAs(me);
    expect((await (await getMe(getRequest('/api/huddle/me'), NO_PARAMS)).json()).college).toBeNull();
    await prisma.user.update({ where: { id: me.id }, data: { college: ' IIT Delhi ' } });
    expect((await (await getMe(getRequest('/api/huddle/me'), NO_PARAMS)).json()).college).toBe('IIT Delhi');
  });
});
