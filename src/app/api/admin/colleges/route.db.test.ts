import { describe, expect, it } from 'vitest';
import { GET, POST } from './route';
import { PATCH } from './[id]/route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

const get = (qs = '') => GET(getRequest(`/api/admin/colleges${qs}`), NO_PARAMS);
const post = (body: unknown) => POST(jsonRequest('/api/admin/colleges', body), NO_PARAMS);
const patch = (id: string, body: unknown) =>
  PATCH(jsonRequest(`/api/admin/colleges/${id}`, body), { params: Promise.resolve({ id }) });

async function admin() {
  const a = await createUser('ADMIN');
  signInAs(a);
  return a;
}
const pending = (requestedById: string, domain = 'p.edu.in') =>
  prisma.college.create({
    data: { slug: `p-${domain}`, name: 'Pending', status: 'PENDING', requestedById, domains: { create: { domain } } },
  });

describe('/api/admin/colleges', () => {
  it('rejects anonymous and non-admin callers', async () => {
    expect((await get()).status).toBe(401);
    const s = await createUser();
    signInAs(s);
    expect((await get()).status).toBe(403);
    expect((await post({ name: 'Nope College', domains: ['n.edu.in'] })).status).toBe(403);
    expect((await patch('x', { action: 'decide', status: 'APPROVED' })).status).toBe(403);
  });

  it('creates an APPROVED college directly', async () => {
    const a = await admin();
    expect((await post({ name: 'Direct College', city: 'Pune', domains: ['direct.edu.in'] })).status).toBe(201);
    expect(await prisma.college.findFirstOrThrow()).toMatchObject({ status: 'APPROVED', decidedById: a.id });
    expect((await post({ name: 'Other', domains: ['direct.edu.in'] })).status).toBe(409);
    expect((await post({ name: 'Other', domains: ['gmail.com'] })).status).toBe(400);
  });

  it('lists with requester details and filters by status', async () => {
    await admin();
    const u = await createUser();
    await pending(u.id);
    const body = await (await get('?status=PENDING')).json();
    expect(body.items[0].requestedBy.email).toBe(u.email);
    expect((await (await get('?status=APPROVED')).json()).items).toEqual([]);
    expect((await get('?status=BOGUS')).status).toBe(400);
  });

  it('approves a pending request once', async () => {
    const a = await admin();
    const c = await pending((await createUser()).id);
    expect((await patch(c.id, { action: 'decide', status: 'APPROVED' })).status).toBe(200);
    expect(await prisma.college.findUniqueOrThrow({ where: { id: c.id } })).toMatchObject({ status: 'APPROVED', decidedById: a.id });
    expect((await patch(c.id, { action: 'decide', status: 'REJECTED' })).status).toBe(409);
    expect((await patch('missing', { action: 'decide', status: 'APPROVED' })).status).toBe(404);
  });

  it('rejecting frees the domains for a new request', async () => {
    await admin();
    const c = await pending((await createUser()).id);
    expect((await patch(c.id, { action: 'decide', status: 'REJECTED' })).status).toBe(200);
    expect(await prisma.collegeDomain.count()).toBe(0);
    expect((await post({ name: 'Again College', domains: ['p.edu.in'] })).status).toBe(201);
  });

  it('adds and removes domains', async () => {
    await admin();
    const c = await pending((await createUser()).id);
    expect((await patch(c.id, { action: 'addDomain', domain: 'Other.edu.in' })).status).toBe(200);
    expect((await patch(c.id, { action: 'addDomain', domain: 'other.edu.in' })).status).toBe(409);
    expect((await patch(c.id, { action: 'addDomain', domain: 'gmail.com' })).status).toBe(400);
    expect((await patch(c.id, { action: 'removeDomain', domain: 'other.edu.in' })).status).toBe(200);
    expect((await patch(c.id, { action: 'removeDomain', domain: 'other.edu.in' })).status).toBe(404);
    expect((await patch(c.id, { action: 'nope' })).status).toBe(400);
  });

  it('refuses parent and child overlaps', async () => {
    await admin();
    await post({ name: 'Base College', domains: ['base.edu.in'] });
    expect((await post({ name: 'Child', domains: ['cs.base.edu.in'] })).status).toBe(409);
    await post({ name: 'Deep College', domains: ['cs.deep.edu.in'] });
    expect((await post({ name: 'Up', domains: ['deep.edu.in'] })).status).toBe(409);
    expect((await post({ name: 'Both', domains: ['x.y.edu.in', 'y.edu.in'] })).status).toBe(400);
  });

  it('refuses overlap and rejected colleges on addDomain', async () => {
    await admin();
    await post({ name: 'Base College', domains: ['base.edu.in'] });
    const c = await pending((await createUser()).id, 'q.edu.in');
    expect((await patch(c.id, { action: 'addDomain', domain: 'cs.base.edu.in' })).status).toBe(409);
    await patch(c.id, { action: 'decide', status: 'REJECTED' });
    expect((await patch(c.id, { action: 'addDomain', domain: 'free.edu.in' })).status).toBe(409);
  });

  it('keeps the 5-domain cap under concurrent adds', async () => {
    await admin();
    const c = await pending((await createUser()).id, 'd0.edu.in');
    const res = await Promise.all(
      [1, 2, 3, 4, 5, 6].map((i) => patch(c.id, { action: 'addDomain', domain: `d${i}.edu.in` }))
    );
    expect(res.filter((r) => r.status === 200)).toHaveLength(4);
    expect(await prisma.collegeDomain.count({ where: { collegeId: c.id } })).toBe(5);
  });

  it('paginates the admin list', async () => {
    await admin();
    await prisma.college.createMany({
      data: Array.from({ length: 55 }, (_, i) => ({ slug: `c${i}`, name: `C${i}`, status: 'APPROVED' as const })),
    });
    const first = await (await get()).json();
    expect(first.items).toHaveLength(50);
    const second = await (await get(`?cursor=${first.nextCursor}`)).json();
    expect(second.items).toHaveLength(5);
    expect(second.nextCursor).toBeNull();
  });

  it('400s a malformed domain on removeDomain', async () => {
    await admin();
    const c = await pending((await createUser()).id);
    expect((await patch(c.id, { action: 'removeDomain', domain: 'not a domain' })).status).toBe(400);
  });
});
