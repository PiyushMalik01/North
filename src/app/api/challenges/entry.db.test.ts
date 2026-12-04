import { describe, expect, it } from 'vitest';
import { GET as getOne } from './[slug]/route';
import { GET as list, POST as postChallenge } from './route';
import { POST as submit } from './[slug]/submission/route';
import { POST as castVote, DELETE as removeVote } from './submissions/[id]/vote/route';
import { GET as proofs } from './proofs/route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { createChallenge, createSubmission, moveWindow } from '@/test/db/challenges';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

const slugCtx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });
const enter = (slug: string, body: unknown = { repoUrl: 'https://github.com/a/b' }) =>
  submit(jsonRequest(`/api/challenges/${slug}/submission`, body), slugCtx(slug));
const see = (slug: string) => getOne(getRequest(`/api/challenges/${slug}`), slugCtx(slug));
const ballot = (id: string) => castVote(jsonRequest('/x', {}), idCtx(id));
const HOUR = 3_600_000;

describe('visibility and entry', () => {
  it('needs a session', async () => {
    expect((await list(getRequest('/api/challenges'), NO_PARAMS)).status).toBe(401);
  });

  it('lets everyone see and enter a platform challenge', async () => {
    const c = await createChallenge(null);
    const u = await createUser();
    signInAs(u);
    expect((await see(c.slug)).status).toBe(200);
    expect((await enter(c.slug)).status).toBe(200);
    const body = await (await list(getRequest('/api/challenges'), NO_PARAMS)).json();
    expect(body.items[0]).toMatchObject({ slug: c.slug, state: 'open', submissionCount: null, mySubmission: 'SUBMITTED', college: null });
  });

  it('hides a college challenge from outsiders and pending members', async () => {
    const college = await createCollege('a.edu.in');
    const c = await createChallenge(college.id);
    signInAs(await createUser());
    expect((await see(c.slug)).status).toBe(404);
    expect((await (await list(getRequest('/api/challenges'), NO_PARAMS)).json()).items).toHaveLength(0);
    signInAs(await addPending(college.id));
    expect((await see(c.slug)).status).toBe(404);
    expect((await enter(c.slug)).status).toBe(404);
    signInAs(await addMember(college.id));
    expect((await enter(c.slug)).status).toBe(200);
    signInAs(await createUser('ADMIN'));
    expect((await see(c.slug)).status).toBe(200);
  });
});

describe('submitting', () => {
  it('is refused before opening and after the deadline', async () => {
    signInAs(await createUser());
    expect((await enter((await createChallenge(null, 'upcoming')).slug)).status).toBe(409);
    expect((await enter((await createChallenge(null, 'judging')).slug)).status).toBe(409);
    expect((await enter((await createChallenge(null, 'closed')).slug)).status).toBe(409);
  });

  it('validates links', async () => {
    const c = await createChallenge(null);
    signInAs(await createUser());
    for (const body of [{}, { note: 'x' }, { repoUrl: '' }, { repoUrl: 'javascript:alert(1)' }, { demoUrl: 'ftp://x.y/z' }, { repoUrl: 'nope' }]) {
      expect((await enter(c.slug, body)).status).toBe(400);
    }
    expect((await enter(c.slug, { demoUrl: 'http://demo.example.com' })).status).toBe(200);
  });

  it('keeps one row per user: a resubmit updates it and resets the status', async () => {
    const c = await createChallenge(null);
    const u = await createUser();
    signInAs(u);
    await enter(c.slug);
    await enter(c.slug, { repoUrl: 'https://github.com/c/d', note: 'v2' });
    const rows = await prisma.challengeSubmission.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ repoUrl: 'https://github.com/c/d', note: 'v2', status: 'SUBMITTED' });
  });

  it('gives one row when the same user submits twice at once', async () => {
    const c = await createChallenge(null);
    signInAs(await createUser());
    const res = await Promise.all([enter(c.slug), enter(c.slug), enter(c.slug)]);
    expect(res.every((r) => r.status === 200)).toBe(true);
    expect(await prisma.challengeSubmission.count()).toBe(1);
  });
});

describe('voting', () => {
  it('needs a verified member, not the author', async () => {
    const college = await createCollege('v.edu.in');
    const c = await createChallenge(null, 'judging');
    const author = await createUser();
    const sub = await createSubmission(c.id, author.id);
    signInAs(await createUser());
    expect((await ballot(sub.id)).status).toBe(403);
    signInAs(await addPending(college.id));
    expect((await ballot(sub.id)).status).toBe(403);
    signInAs(await addMember(college.id, 'STUDENT', author.id));
    expect((await ballot(sub.id)).status).toBe(403);
    signInAs(await addMember(college.id));
    expect((await ballot(sub.id)).status).toBe(201);
    expect((await ballot(sub.id)).status).toBe(409);
    expect((await removeVote(getRequest('/x'), idCtx(sub.id))).status).toBe(200);
    expect((await removeVote(getRequest('/x'), idCtx(sub.id))).status).toBe(404);
  });

  it('is limited to the challenge college, and closed once judged', async () => {
    const mine = await createCollege('m.edu.in');
    const other = await createCollege('o.edu.in');
    const c = await createChallenge(mine.id);
    const sub = await createSubmission(c.id, (await addMember(mine.id)).id);
    signInAs(await addMember(other.id));
    expect((await ballot(sub.id)).status).toBe(404);
    const voter = await addMember(mine.id);
    signInAs(voter);
    await moveWindow(c.id, new Date(Date.now() - 2 * HOUR), new Date(Date.now() - HOUR));
    expect((await ballot(sub.id)).status).toBe(201);
    await prisma.challenge.update({ where: { id: c.id }, data: { judgedAt: new Date() } });
    expect((await ballot(sub.id)).status).toBe(409);
  });

  it('counts duplicate concurrent votes once', async () => {
    const college = await createCollege('d.edu.in');
    const c = await createChallenge(null, 'judging');
    const sub = await createSubmission(c.id, (await createUser()).id);
    signInAs(await addMember(college.id));
    const res = await Promise.all([ballot(sub.id), ballot(sub.id)]);
    expect(res.map((r) => r.status).sort()).toEqual([201, 409]);
  });
});

describe('voting phases', () => {
  it('is refused while open, and entrants see only their own entry', async () => {
    const college = await createCollege('p.edu.in');
    const c = await createChallenge(college.id, 'open');
    const a = await addMember(college.id);
    const b = await addMember(college.id);
    const sa = await createSubmission(c.id, a.id);
    await createSubmission(c.id, b.id);
    signInAs(b);
    expect((await ballot(sa.id)).status).toBe(409);
    const body = await (await see(c.slug)).json();
    expect(body.submissions).toHaveLength(1);
    expect(body.submissions[0].author.id).toBe(b.id);
  });

  it('shows all entries to eligible voters in judging, with vote counts only for the poster', async () => {
    const college = await createCollege('q.edu.in');
    const c = await createChallenge(college.id, 'judging');
    const a = await addMember(college.id);
    const sa = await createSubmission(c.id, a.id);
    const voter = await addMember(college.id);
    signInAs(voter);
    expect((await ballot(sa.id)).status).toBe(201);
    let body = await (await see(c.slug)).json();
    expect(body.submissions).toHaveLength(1);
    expect(body.submissions[0]).toMatchObject({ votes: null, iVoted: true, repoUrl: 'https://github.com/a/b' });
    signInAs(await addPending(college.id));
    expect((await see(c.slug)).status).toBe(404);
    signInAs(await createUser('ADMIN'));
    body = await (await see(c.slug)).json();
    expect(body.submissions[0].votes).toBe(1);
  });
});

describe('poster rules and counts', () => {
  it('keeps the poster out of their own challenge', async () => {
    const poster = await createUser('ADMIN');
    const c = await createChallenge(null, 'judging');
    await prisma.challenge.update({ where: { id: c.id }, data: { postedById: poster.id } });
    const sub = await createSubmission(c.id, (await createUser()).id);
    const college = await createCollege('r.edu.in');
    await addMember(college.id, 'STUDENT', poster.id);
    signInAs(poster);
    expect((await ballot(sub.id)).status).toBe(403);
    const open = await createChallenge(null, 'open');
    await prisma.challenge.update({ where: { id: open.id }, data: { postedById: poster.id } });
    expect((await enter(open.slug)).status).toBe(403);
  });

  it('hides the entry count while open, except from the poster and admins', async () => {
    const c = await createChallenge(null, 'open');
    const j = await createChallenge(null, 'judging');
    await createSubmission(c.id, (await createUser()).id);
    await createSubmission(j.id, (await createUser()).id);
    const counts = async () =>
      Object.fromEntries((await (await list(getRequest('/api/challenges'), NO_PARAMS)).json()).items.map((i: { slug: string; submissionCount: number | null }) => [i.slug, i.submissionCount]));
    signInAs(await createUser());
    expect(await counts()).toMatchObject({ [c.slug]: null, [j.slug]: 1 });
    signInAs(await createUser('ADMIN'));
    expect(await counts()).toMatchObject({ [c.slug]: 1, [j.slug]: 1 });
  });

  it('limits proofs to what the asker can see, except for the owner', async () => {
    const college = await createCollege('s.edu.in');
    const owner = await addMember(college.id);
    const plat = await createChallenge(null, 'closed');
    const priv = await createChallenge(college.id, 'closed');
    for (const ch of [plat, priv]) {
      const s = await createSubmission(ch.id, owner.id, 'ACCEPTED');
      await prisma.challengeSubmission.update({ where: { id: s.id }, data: { reviewedAt: new Date() } });
    }
    const ask = async () => (await (await proofs(getRequest(`/api/challenges/proofs?userId=${owner.id}`), NO_PARAMS)).json()).proofs;
    signInAs(await createUser());
    expect(await ask()).toHaveLength(1);
    signInAs(await addMember(college.id));
    expect(await ask()).toHaveLength(2);
    signInAs(owner);
    expect(await ask()).toHaveLength(2);
  });

  it('gives a non-poster the same 403 whether the college slug exists or not', async () => {
    const college = await createCollege('t.edu.in');
    signInAs(await createUser());
    const body = (collegeSlug: string) => ({ title: 'T T', brief: 'b', collegeSlug, closesAt: new Date(Date.now() + HOUR).toISOString() });
    const r = (b: unknown) => postChallenge(jsonRequest('/api/challenges', b), NO_PARAMS);
    expect((await r(body(college.slug))).status).toBe(403);
    expect((await r(body('nope'))).status).toBe(403);
  });
});

describe('proof of work', () => {
  it('lists accepted work of a judged challenge for anyone, without links', async () => {
    const c = await createChallenge(null, 'closed');
    const owner = await createUser();
    const sub = await createSubmission(c.id, owner.id, 'ACCEPTED');
    await prisma.challengeSubmission.update({ where: { id: sub.id }, data: { reviewedAt: new Date(), winner: true } });
    await createSubmission((await createChallenge(null, 'closed')).id, owner.id, 'REJECTED');
    signInAs(await createUser());
    const body = await (await proofs(getRequest(`/api/challenges/proofs?userId=${owner.id}`), NO_PARAMS)).json();
    expect(body.proofs).toHaveLength(1);
    expect(body.proofs[0]).toMatchObject({ slug: c.slug, winner: true, college: null });
    expect(JSON.stringify(body)).not.toContain('github');
  });
});

describe('posting', () => {
  it('lets platform admins post and suffixes the slug', async () => {
    signInAs(await createUser('ADMIN'));
    const body = { title: 'Same Title', brief: 'b', closesAt: new Date(Date.now() + HOUR).toISOString() };
    const r = (b: unknown) => postChallenge(jsonRequest('/api/challenges', b), NO_PARAMS);
    expect((await r(body)).status).toBe(201);
    expect((await (await r(body)).json()).challenge.slug).toBe('same-title-2');
    expect((await r({ ...body, closesAt: new Date(Date.now() - HOUR).toISOString() })).status).toBe(400);
    signInAs(await createUser());
    expect((await r(body)).status).toBe(403);
  });
});
