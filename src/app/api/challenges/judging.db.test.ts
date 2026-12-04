import { describe, expect, it } from 'vitest';
import { GET as getOne, PATCH as patch, DELETE as del } from './[slug]/route';
import { POST as close } from './[slug]/close/route';
import { PATCH as review } from './submissions/[id]/route';
import { createUser } from '@/test/db/helpers';
import { addMember, createCollege } from '@/test/db/college-members';
import { createChallenge, createSubmission } from '@/test/db/challenges';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

const slugCtx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (method: string, body?: unknown) =>
  new Request('http://localhost/x', { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
const mark = (id: string, body: unknown) => review(send('PATCH', body), idCtx(id));
const view = async (slug: string) => (await getOne(send('GET'), slugCtx(slug))).json();

/** A college challenge in judging with its college admin, a rival college admin and two entrants. */
async function setup(phase: 'open' | 'judging' = 'judging') {
  const college = await createCollege('j.edu.in');
  const admin = await addMember(college.id, 'COLLEGE_ADMIN');
  const c = await createChallenge(college.id, phase);
  const a = await addMember(college.id);
  const b = await addMember(college.id);
  const sa = await createSubmission(c.id, a.id);
  const sb = await createSubmission(c.id, b.id);
  return { college, admin, c, a, b, sa, sb };
}

describe('review', () => {
  it('is refused before the deadline', async () => {
    const s = await setup('open');
    signInAs(s.admin);
    expect((await mark(s.sa.id, { status: 'ACCEPTED' })).status).toBe(409);
  });

  it('is for the poster or a platform admin only', async () => {
    const s = await setup();
    signInAs(s.a);
    expect((await mark(s.sb.id, { status: 'ACCEPTED' })).status).toBe(403);
    const other = await createCollege('k.edu.in');
    signInAs(await addMember(other.id, 'COLLEGE_ADMIN'));
    expect((await mark(s.sb.id, { status: 'ACCEPTED' })).status).toBe(404);
    signInAs(await createUser('ADMIN'));
    expect((await mark(s.sb.id, { status: 'ACCEPTED' })).status).toBe(200);
  });

  it('refuses a poster-admin judging their own entry', async () => {
    const s = await setup();
    signInAs(s.admin);
    const own = await createSubmission(s.c.id, s.admin.id);
    expect((await mark(own.id, { status: 'ACCEPTED' })).status).toBe(403);
  });

  it('clears the winner flag on reject and never keeps winner without ACCEPTED', async () => {
    const s = await setup();
    signInAs(s.admin);
    expect((await mark(s.sa.id, { status: 'ACCEPTED', winner: true })).status).toBe(200);
    expect((await prisma.challengeSubmission.findUniqueOrThrow({ where: { id: s.sa.id } })).winner).toBe(true);
    expect((await mark(s.sa.id, { status: 'REJECTED', winner: true })).status).toBe(200);
    const row = await prisma.challengeSubmission.findUniqueOrThrow({ where: { id: s.sa.id } });
    expect(row).toMatchObject({ status: 'REJECTED', winner: false, reviewedById: s.admin.id });
    expect(row.reviewedAt).not.toBeNull();
  });
});

describe('closing judging and what each viewer sees', () => {
  it('is blocked while a submission is undecided, and then freezes review', async () => {
    const s = await setup();
    signInAs(s.admin);
    expect((await close(send('POST'), slugCtx(s.c.slug))).status).toBe(409);
    await mark(s.sa.id, { status: 'ACCEPTED', winner: true });
    await mark(s.sb.id, { status: 'REJECTED' });
    signInAs(s.a);
    expect((await close(send('POST'), slugCtx(s.c.slug))).status).toBe(403);
    signInAs(s.admin);
    expect((await close(send('POST'), slugCtx(s.c.slug))).status).toBe(200);
    expect((await close(send('POST'), slugCtx(s.c.slug))).status).toBe(409);
    expect((await mark(s.sb.id, { status: 'ACCEPTED' })).status).toBe(409);
  });

  it('shows verified members all entries in judging without counts, and accepted work after', async () => {
    const s = await setup();
    signInAs(s.a);
    let body = await view(s.c.slug);
    expect(body.submissions).toHaveLength(2);
    expect(body.submissions[0].votes).toBeNull();
    signInAs(s.admin);
    body = await view(s.c.slug);
    expect(body.submissions).toHaveLength(2);
    expect(body.submissions[0].votes).toBe(0);
    await mark(s.sa.id, { status: 'ACCEPTED', winner: true });
    await mark(s.sb.id, { status: 'REJECTED' });
    await close(send('POST'), slugCtx(s.c.slug));
    signInAs(s.b);
    body = await view(s.c.slug);
    const ids = body.submissions.map((x: { id: string }) => x.id).sort();
    expect(ids).toEqual([s.sa.id, s.sb.id].sort());
    signInAs(await addMember(s.college.id));
    body = await view(s.c.slug);
    expect(body.submissions).toHaveLength(1);
    expect(body.submissions[0]).toMatchObject({ winner: true, votes: 0 });
    expect(JSON.stringify(body)).not.toContain('@');
  });
});

describe('editing and deleting', () => {
  it('extends but never shortens below now, and deletes only an empty challenge', async () => {
    const s = await setup('open');
    signInAs(s.admin);
    const later = new Date(Date.now() + 5 * 3_600_000).toISOString();
    expect((await patch(send('PATCH', { closesAt: later }), slugCtx(s.c.slug))).status).toBe(200);
    expect((await patch(send('PATCH', { closesAt: new Date(Date.now() - 1000).toISOString() }), slugCtx(s.c.slug))).status).toBe(400);
    expect((await patch(send('PATCH', {}), slugCtx(s.c.slug))).status).toBe(400);
    signInAs(s.a);
    expect((await patch(send('PATCH', { title: 'x y' }), slugCtx(s.c.slug))).status).toBe(403);
    signInAs(s.admin);
    expect((await del(send('DELETE'), slugCtx(s.c.slug))).status).toBe(409);
    const empty = await createChallenge(s.college.id);
    expect((await del(send('DELETE'), slugCtx(empty.slug))).status).toBe(200);
    expect((await del(send('DELETE'), slugCtx(empty.slug))).status).toBe(404);
  });
});
