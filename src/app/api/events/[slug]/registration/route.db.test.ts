import { describe, expect, it } from 'vitest';
import { DELETE, POST } from './route';
import { createUser } from '@/test/db/helpers';
import { addMember, createCollege } from '@/test/db/college-members';
import { inDays, makeEvent } from '@/test/db/events';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';
import { register } from '@/lib/events/registration';

const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const reg = (slug: string) => POST(new Request('http://localhost/x', { method: 'POST' }), ctx(slug));
const unreg = (slug: string) => DELETE(new Request('http://localhost/x', { method: 'DELETE' }), ctx(slug));

describe('/api/events/[slug]/registration', () => {
  it('registers once, reports spots, and unregisters', async () => {
    const ev = await makeEvent({ capacity: 3 });
    signInAs(await createUser());
    const res = await reg(ev.slug);
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ registered: true, registrationCount: 1, spotsLeft: 2 });
    expect((await reg(ev.slug)).status).toBe(409);
    expect(await unreg(ev.slug)).toMatchObject({ status: 200 });
    expect((await unreg(ev.slug)).status).toBe(404);
    expect(await prisma.eventRegistration.count()).toBe(0);
  });

  it('lets exactly capacity of many concurrent registrations succeed', async () => {
    const ev = await makeEvent({ capacity: 3 });
    const users = await Promise.all(Array.from({ length: 8 }, () => createUser()));
    const results = await Promise.allSettled(users.map((u) => register(u.id, ev.slug)));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect(results.filter((r) => r.status === 'rejected').every((r) => (r as PromiseRejectedResult).reason.status === 409)).toBe(true);
    expect(await prisma.eventRegistration.count({ where: { eventId: ev.id } })).toBe(3);
  });

  it('survives a double click from one user', async () => {
    const ev = await makeEvent();
    const u = await createUser();
    const results = await Promise.allSettled([register(u.id, ev.slug), register(u.id, ev.slug)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await prisma.eventRegistration.count()).toBe(1);
  });

  it('refuses registering or leaving once the event has started', async () => {
    const past = await makeEvent({ startsAt: inDays(-1) });
    const u = await createUser();
    signInAs(u);
    expect((await reg(past.slug)).status).toBe(409);
    await prisma.eventRegistration.create({ data: { eventId: past.id, userId: u.id } });
    expect((await unreg(past.slug)).status).toBe(409);
  });

  it('answers 404 for an event the user cannot see, and for a deleted one', async () => {
    const college = await createCollege('r.edu.in');
    const hidden = await makeEvent({ audience: 'COLLEGE', collegeId: college.id });
    signInAs(await createUser());
    expect((await reg(hidden.slug)).status).toBe(404);
    signInAs(await addMember(college.id));
    expect((await reg(hidden.slug)).status).toBe(201);
    await prisma.event.delete({ where: { id: hidden.id } });
    expect((await reg(hidden.slug)).status).toBe(404);
  });

  it('lets someone who lost access still free their seat, with a generic 404 otherwise', async () => {
    const college = await createCollege('left.edu.in');
    const ev = await makeEvent({ audience: 'COLLEGE', collegeId: college.id });
    const member = await addMember(college.id);
    signInAs(member);
    expect((await reg(ev.slug)).status).toBe(201);
    await prisma.collegeMember.delete({ where: { userId: member.id } });
    expect((await reg(ev.slug)).status).toBe(404);
    expect((await unreg(ev.slug)).status).toBe(200);
    expect(await prisma.eventRegistration.count()).toBe(0);
    const stranger = await createUser();
    signInAs(stranger);
    const hidden = await unreg(ev.slug);
    const missing = await unreg('no-such-event');
    expect([hidden.status, missing.status]).toEqual([404, 404]);
    expect(await hidden.json()).toEqual(await missing.json());
  });
});
