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
    expect((await patch(c.id, { action: 'addDomain', domain: 'Mail.P.edu.in' })).status).toBe(200);
    expect((await patch(c.id, { action: 'addDomain', domain: 'mail.p.edu.in' })).status).toBe(409);
    expect((await patch(c.id, { action: 'addDomain', domain: 'gmail.com' })).status).toBe(400);
    expect((await patch(c.id, { action: 'removeDomain', domain: 'mail.p.edu.in' })).status).toBe(200);
    expect((await patch(c.id, { action: 'removeDomain', domain: 'mail.p.edu.in' })).status).toBe(404);
    expect((await patch(c.id, { action: 'nope' })).status).toBe(400);
  });
});
