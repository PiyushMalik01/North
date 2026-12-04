import { describe, expect, it } from 'vitest';
import { GET, POST } from './route';
import { GET as getOne, PATCH, DELETE } from './[slug]/route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { inDays, makeCommunity, makeEvent } from '@/test/db/events';
import { signInAs, signOut } from '@/test/db/session';
import { prisma } from '@/lib/prisma';
import { listEvents } from '@/lib/events/read';

const list = async (qs = '') => (await GET(getRequest(`/api/events${qs}`), NO_PARAMS)).json();
const slugs = async (qs = '') => (await list(qs)).events.map((e: { slug: string }) => e.slug) as string[];
const post = (body: unknown) => POST(jsonRequest('/api/events', body), NO_PARAMS);
const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const one = (slug: string) => getOne(getRequest(`/api/events/${slug}`), ctx(slug));
const patch = (slug: string, body: unknown) =>
  PATCH(new Request(`http://localhost/api/events/${slug}`, { method: 'PATCH', body: JSON.stringify(body) }), ctx(slug));
const del = (slug: string) => DELETE(new Request(`http://localhost/api/events/${slug}`, { method: 'DELETE' }), ctx(slug));

const body = (extra: object = {}) => ({
  audience: 'PUBLIC', kind: 'WORKSHOP', title: 'Rust Night', host: 'Me', blurb: 'Learn some Rust together',
  startsAt: inDays(5).toISOString(), ...extra,
});

describe('GET /api/events visibility', () => {
  it('needs a session', async () => {
    signOut();
    expect((await GET(getRequest('/api/events'), NO_PARAMS)).status).toBe(401);
  });

  it('shows public events to anyone, and college and community events only to their members', async () => {
    const college = await createCollege('one.edu.in');
    const other = await createCollege('two.edu.in');
    const student = await addMember(college.id);
    const outsider = await createUser();
    const pending = await addPending(college.id);
    const otherStudent = await addMember(other.id);
    const community = await makeCommunity(null, [student.id]);
    const pub = await makeEvent();
    const col = await makeEvent({ audience: 'COLLEGE', collegeId: college.id });
    const com = await makeEvent({ audience: 'COMMUNITY', communityId: community.id });

    signInAs(student);
    expect(await slugs()).toEqual(expect.arrayContaining([pub.slug, col.slug, com.slug]));
    for (const u of [outsider, pending, otherStudent]) {
      signInAs(u);
      const seen = await slugs();
      expect(seen).toEqual([pub.slug]);
      expect((await one(col.slug)).status).toBe(404);
      expect((await one(com.slug)).status).toBe(404);
      expect((await one(pub.slug)).status).toBe(200);
    }
  });

  it('lists upcoming ascending, past descending, filters by kind and pages by 30', async () => {
    const u = await createUser();
    signInAs(u);
    const later = await makeEvent({ startsAt: inDays(9), kind: 'CONTEST' });
    const sooner = await makeEvent({ startsAt: inDays(2) });
    const old1 = await makeEvent({ startsAt: inDays(-9) });
    const old2 = await makeEvent({ startsAt: inDays(-2) });
    expect(await slugs()).toEqual([sooner.slug, later.slug]);
    expect(await slugs('?scope=past')).toEqual([old2.slug, old1.slug]);
    expect(await slugs('?kind=CONTEST')).toEqual([later.slug]);
    expect((await GET(getRequest('/api/events?kind=NOPE'), NO_PARAMS)).status).toBe(400);

    await prisma.event.createMany({
      data: Array.from({ length: 31 }, (_, i) => ({ slug: `bulk-${i}`, kind: 'MEETUP' as const, title: 't', host: 'h', blurb: 'blurb here', startsAt: inDays(20 + i) })),
    });
    const first = await list();
    expect(first.events).toHaveLength(30);
    const second = await list(`?cursor=${first.nextCursor}`);
    expect(second.events.length).toBe(33 - 30);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.events, ...second.events].map((e: { slug: string }) => e.slug)).size).toBe(33);
  });

  it('reports registration state and never an email', async () => {
    const u = await createUser();
    const ev = await makeEvent({ capacity: 5, createdById: u.id });
    await prisma.eventRegistration.create({ data: { eventId: ev.id, userId: u.id } });
    signInAs(u);
    const item = (await list()).events[0];
    expect(item).toMatchObject({ registered: true, registrationCount: 1, spotsLeft: 4 });
    expect(JSON.stringify(item)).not.toContain('@');
  });
});

describe('POST /api/events permissions', () => {
  it('lets a platform admin create any audience', async () => {
    const admin = await createUser('ADMIN');
    const college = await createCollege('a.edu.in');
    const community = await makeCommunity(null);
    signInAs(admin);
    expect((await post(body({ featured: true }))).status).toBe(201);
    expect((await post(body({ audience: 'COLLEGE', collegeSlug: college.slug }))).status).toBe(201);
    expect((await post(body({ audience: 'COMMUNITY', communitySlug: community.slug }))).status).toBe(201);
    expect((await post(body({ audience: 'COLLEGE' }))).status).toBe(403);
  });

  it('lets a college admin host for their own college only', async () => {
    const mine = await createCollege('m.edu.in');
    const theirs = await createCollege('t.edu.in');
    signInAs(await addMember(mine.id, 'COLLEGE_ADMIN'));
    expect((await post(body({ audience: 'COLLEGE' }))).status).toBe(201);
    expect((await post(body({ audience: 'PUBLIC', title: 'Open day' }))).status).toBe(201);
    expect((await post(body({ audience: 'COLLEGE', collegeSlug: theirs.slug }))).status).toBe(403);
    expect((await post(body({ featured: true }))).status).toBe(403);
    expect(await prisma.event.findFirstOrThrow({ where: { audience: 'COLLEGE' } })).toMatchObject({ collegeId: mine.id });
  });

  it('refuses a pending college, a student, a college teacher and a plain user', async () => {
    const pendingCollege = await createCollege('p.edu.in', 'PENDING');
    const approved = await createCollege('q.edu.in');
    const people = [await addMember(pendingCollege.id, 'COLLEGE_ADMIN'), await addMember(approved.id, 'STUDENT'), await addMember(approved.id, 'TEACHER'), await createUser()];
    for (const p of people) {
      signInAs(p);
      expect((await post(body())).status).toBe(403);
      expect((await post(body({ audience: 'COLLEGE' }))).status).toBe(403);
    }
  });

  it('lets only the owner create a community event', async () => {
    const owner = await createUser();
    const member = await createUser();
    const community = await makeCommunity(owner.id, [member.id]);
    const input = body({ audience: 'COMMUNITY', communitySlug: community.slug });
    signInAs(member);
    expect((await post(input)).status).toBe(403);
    signInAs(owner);
    const res = await post(input);
    expect(res.status).toBe(201);
    expect((await res.json()).event).toMatchObject({ audience: 'COMMUNITY', community: { slug: community.slug } });
    expect((await post(body({ audience: 'COMMUNITY', communitySlug: 'nope' }))).status).toBe(403);
  });

  it('validates the input and suffixes a colliding slug', async () => {
    signInAs(await createUser('ADMIN'));
    expect((await post(body({ url: 'javascript:alert(1)' }))).status).toBe(400);
    expect((await post(body({ startsAt: inDays(-1).toISOString() }))).status).toBe(400);
    expect((await post(body({ endsAt: inDays(1).toISOString() }))).status).toBe(400);
    expect((await post(body({ capacity: 0 }))).status).toBe(400);
    const a = (await (await post(body())).json()).event.slug;
    const b = (await (await post(body())).json()).event.slug;
    expect([a, b]).toEqual(['rust-night', 'rust-night-2']);
  });
});

describe('PATCH and DELETE /api/events/[slug]', () => {
  it('lets the owner and admin change, and hides the event from others with a 404', async () => {
    const owner = await createUser();
    const community = await makeCommunity(owner.id, []);
    const ev = await makeEvent({ audience: 'COMMUNITY', communityId: community.id });
    const member = await createUser();
    signInAs(member);
    expect((await patch(ev.slug, { title: 'Hijack' })).status).toBe(404);
    expect((await del(ev.slug)).status).toBe(404);
    await prisma.membership.create({ data: { userId: member.id, communityId: community.id } });
    expect((await patch(ev.slug, { title: 'Hijack' })).status).toBe(403);
    expect((await del(ev.slug)).status).toBe(403);
    signInAs(owner);
    const res = await patch(ev.slug, { title: 'Renamed', capacity: 10 });
    expect(res.status).toBe(200);
    expect((await res.json()).event).toMatchObject({ title: 'Renamed', capacity: 10, slug: ev.slug });
    expect((await patch(ev.slug, { audience: 'PUBLIC' })).status).toBe(400);
    expect((await del(ev.slug)).status).toBe(200);
    expect((await one(ev.slug)).status).toBe(404);
  });

  it('checks college admins against their own college, and the creator for public events', async () => {
    const mine = await createCollege('m2.edu.in');
    const theirs = await createCollege('t2.edu.in');
    const admin = await addMember(mine.id, 'COLLEGE_ADMIN');
    const rival = await addMember(theirs.id, 'COLLEGE_ADMIN');
    const own = await makeEvent({ audience: 'COLLEGE', collegeId: mine.id });
    const hosted = await makeEvent({ createdById: admin.id });
    signInAs(rival);
    expect((await patch(own.slug, { title: 'Nope' })).status).toBe(404);
    expect((await patch(hosted.slug, { title: 'Nope' })).status).toBe(403);
    signInAs(admin);
    expect((await patch(own.slug, { title: 'Mine' })).status).toBe(200);
    expect((await patch(hosted.slug, { title: 'Mine too' })).status).toBe(200);
    signInAs(await createUser('ADMIN'));
    expect((await patch(own.slug, { featured: true })).status).toBe(200);
    expect((await del(hosted.slug)).status).toBe(200);
  });

  it('refuses capacity below the current registrations and a start in the past', async () => {
    const admin = await createUser('ADMIN');
    const ev = await makeEvent({ capacity: 5 });
    const [a, b] = [await createUser(), await createUser()];
    await prisma.eventRegistration.createMany({ data: [a, b].map((u) => ({ eventId: ev.id, userId: u.id })) });
    signInAs(admin);
    expect((await patch(ev.slug, { capacity: 1 })).status).toBe(409);
    expect((await patch(ev.slug, { capacity: 2 })).status).toBe(200);
    expect((await patch(ev.slug, { startsAt: inDays(-1).toISOString() })).status).toBe(400);
    expect((await patch(ev.slug, { endsAt: inDays(-1).toISOString() })).status).toBe(400);
  });
});

describe('event lifecycle and listing details', () => {
  it('refuses to edit an event that has started', async () => {
    const ev = await makeEvent({ startsAt: inDays(-1), endsAt: inDays(1) });
    signInAs(await createUser('ADMIN'));
    expect((await patch(ev.slug, { title: 'Late' })).status).toBe(409);
  });

  it('keeps an event upcoming until it ends, but registration closed at the start', async () => {
    const running = await makeEvent({ startsAt: new Date(Date.now() - 3_600_000), endsAt: new Date(Date.now() + 3_600_000) });
    const over = await makeEvent({ startsAt: inDays(-2), endsAt: inDays(-1) });
    const noEnd = await makeEvent({ startsAt: new Date(Date.now() - 3_600_000) });
    signInAs(await createUser());
    expect(await slugs()).toEqual([running.slug]);
    expect((await slugs('?scope=past')).sort()).toEqual([over.slug, noEnd.slug].sort());
  });

  it('rejects a malformed cursor and treats an invisible event cursor as a plain position', async () => {
    const college = await createCollege('cur.edu.in');
    const hidden = await makeEvent({ audience: 'COLLEGE', collegeId: college.id, startsAt: inDays(1) });
    const a = await makeEvent({ startsAt: inDays(2) });
    const b = await makeEvent({ startsAt: inDays(3) });
    const u = await createUser();
    signInAs(u);
    for (const c of ['%%%', 'abc', Buffer.from('{}').toString('base64url'), Buffer.from('[1,2]').toString('base64url'), Buffer.from('["x","y"]').toString('base64url')]) {
      expect((await GET(getRequest('/api/events?cursor=' + c), NO_PARAMS)).status).toBe(400);
    }
    const at = (e: { startsAt: Date; id: string }) => Buffer.from(JSON.stringify([e.startsAt.toISOString(), e.id])).toString('base64url');
    expect(await slugs('?cursor=' + at(hidden))).toEqual([a.slug, b.slug]);
    expect(await slugs('?cursor=' + at({ startsAt: inDays(1), id: 'does-not-exist' }))).toEqual([a.slug, b.slug]);
    expect(await slugs('?cursor=' + at(a))).toEqual([b.slug]);
  });

  it('lists every event for a platform admin', async () => {
    const college = await createCollege('adm.edu.in');
    const ev = await makeEvent({ audience: 'COLLEGE', collegeId: college.id });
    const admin = await createUser('ADMIN');
    expect((await listEvents(admin.id, {}, true)).events.map((e) => e.slug)).toEqual([ev.slug]);
    signInAs(admin);
    expect(await slugs()).toEqual([ev.slug]);
  });
});
