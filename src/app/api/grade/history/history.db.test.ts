import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GET as list } from './route';
import { GET as detail } from './[id]/route';
import { prisma } from '@/lib/prisma';
import { createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const listFor = (challengeId?: string) =>
  list(getRequest(`/api/grade/history${challengeId === undefined ? '' : `?challengeId=${challengeId}`}`), {
    params: Promise.resolve({}),
  });
const detailOf = (id: string) =>
  detail(getRequest(`/api/grade/history/${id}`), { params: Promise.resolve({ id }) });

const row = (userId: string, extra: Record<string, unknown> = {}) =>
  prisma.codeSubmission.create({
    data: {
      userId,
      challengeId: 'sum-array',
      source: 'learner source',
      fingerprint: [1, 2, 3],
      similarity: 0.9,
      similarToId: 'someone',
      language: 'python',
      passed: false,
      passedCount: 1,
      total: 5,
      ...extra,
    },
  });

describe('code history', () => {
  beforeEach(() => {
    // Reading history runs no code, so it must work with the runner off.
    vi.stubEnv('PISTON_URL', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('answers 401 when signed out', async () => {
    expect((await listFor('sum-array')).status).toBe(401);
    expect((await detailOf('x')).status).toBe(401);
  });

  it('answers 400 for a missing or empty challengeId', async () => {
    signInAs(await createUser());
    expect((await listFor()).status).toBe(400);
    expect((await listFor('')).status).toBe(400);
  });

  it('lists only the caller rows for the challenge, newest first, without reviewer fields', async () => {
    const me = await createUser();
    const other = await createUser();
    const older = await row(me.id, { createdAt: new Date('2026-01-01') });
    const newer = await row(me.id, { passed: true, createdAt: new Date('2026-02-01') });
    await row(me.id, { challengeId: 'other-challenge' });
    await row(other.id);
    signInAs(me);
    const res = await listFor('sum-array');
    expect(res.status).toBe(200);
    const { submissions, now } = await res.json();
    expect(Math.abs(now - Date.now())).toBeLessThan(60_000);
    expect(submissions.map((s: { id: string }) => s.id)).toEqual([newer.id, older.id]);
    expect(Object.keys(submissions[0]).sort()).toEqual(
      ['createdAt', 'elapsedMs', 'id', 'language', 'passed', 'passedCount', 'total'].sort()
    );
  });

  it('returns elapsedMs as stored, null for a row without one', async () => {
    const me = await createUser();
    await row(me.id, { elapsedMs: 4200, createdAt: new Date('2026-02-01') });
    await row(me.id, { createdAt: new Date('2026-01-01') });
    signInAs(me);
    const { submissions } = await (await listFor('sum-array')).json();
    expect(submissions.map((s: { elapsedMs: number | null }) => s.elapsedMs)).toEqual([4200, null]);
  });

  it('returns a null language as stored for a row from before history was kept', async () => {
    const me = await createUser();
    const old = await row(me.id, { language: null, passed: true, passedCount: null, total: null });
    signInAs(me);
    expect((await (await listFor('sum-array')).json()).submissions[0].language).toBeNull();
    expect((await (await detailOf(old.id)).json()).language).toBeNull();
  });

  it('answers an empty list for an unknown challenge', async () => {
    signInAs(await createUser());
    expect(await (await listFor('nope')).json()).toEqual({ submissions: [], now: expect.any(Number) });
  });

  it('returns the source and the exact fields for the caller own row', async () => {
    const me = await createUser();
    const mine = await row(me.id);
    signInAs(me);
    const res = await detailOf(mine.id);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      id: mine.id,
      challengeId: 'sum-array',
      language: 'python',
      passed: false,
      passedCount: 1,
      total: 5,
      source: 'learner source',
    });
    expect(Object.keys(body).sort()).toEqual(
      ['challengeId', 'createdAt', 'id', 'language', 'passed', 'passedCount', 'source', 'total'].sort()
    );
  });

  it('answers 404, not 403, for another learner or a missing id', async () => {
    const theirs = await row((await createUser()).id);
    signInAs(await createUser());
    expect((await detailOf(theirs.id)).status).toBe(404);
    expect((await detailOf('missing')).status).toBe(404);
  });
});
