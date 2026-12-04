import { describe, expect, it } from 'vitest';
import { GET, POST } from './route';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

const post = (body: unknown) => POST(jsonRequest('/api/colleges', body), NO_PARAMS);
const get = (qs = '') => GET(getRequest(`/api/colleges${qs}`), NO_PARAMS);
const input = (domain = 'iitb.ac.in', name = 'IIT Bombay') => ({ name, domains: [domain] });

describe('/api/colleges', () => {
  it('needs a session', async () => {
    expect((await post(input())).status).toBe(401);
    expect((await get()).status).toBe(401);
  });

  it('creates a PENDING request owned by the caller', async () => {
    const u = await createUser();
    signInAs(u);
    const res = await post(input('@IITB.ac.in'));
    expect(res.status).toBe(201);
    const row = await prisma.college.findFirstOrThrow({ include: { domains: true } });
    expect(row).toMatchObject({ status: 'PENDING', requestedById: u.id, slug: 'iit-bombay' });
    expect(row.domains.map((d) => d.domain)).toEqual(['iitb.ac.in']);
  });

  it('validates the body', async () => {
    signInAs(await createUser());
    expect((await post({ name: 'x', domains: [] })).status).toBe(400);
    expect((await post({ name: 'Ok College', domains: ['a.in', 'b.in', 'c.in', 'd.in', 'e.in', 'f.in'] })).status).toBe(400);
    expect((await post({ name: 'Ok College', domains: ['not a domain'] })).status).toBe(400);
  });

  it('refuses public providers and bare suffixes', async () => {
    signInAs(await createUser());
    for (const d of ['gmail.com', 'ac.in', 'Yahoo.co.in']) {
      expect((await post(input(d))).status).toBe(400);
    }
    expect(await prisma.college.count()).toBe(0);
  });

  it('409s on a taken domain without naming the other college', async () => {
    signInAs(await createUser());
    await post(input());
    signInAs(await createUser());
    const res = await post(input('iitb.ac.in', 'Another'));
    expect(res.status).toBe(409);
    expect(JSON.stringify(await res.json())).not.toContain('IIT Bombay');
  });

  it('allows one pending request per user, even when racing', async () => {
    signInAs(await createUser());
    const results = await Promise.all([post(input('a.edu.in', 'College A')), post(input('b.edu.in', 'College B'))]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.college.count()).toBe(1);
  });

  it('suffixes the slug on a name collision', async () => {
    signInAs(await createUser());
    await post(input('one.edu.in', 'Same Name'));
    signInAs(await createUser());
    await post(input('two.edu.in', 'Same Name'));
    const slugs = (await prisma.college.findMany()).map((c) => c.slug).sort();
    expect(slugs).toEqual(['same-name', 'same-name-2']);
  });

  it('rate limits at 3 a day', async () => {
    signInAs(await createUser());
    await prisma.college.create({ data: { slug: 'x', name: 'X', status: 'REJECTED' } });
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await post(input(`d${i}.edu.in`, `C${i}`));
      codes.push(r.status);
      if (r.status === 201) await prisma.college.updateMany({ data: { status: 'REJECTED' } });
    }
    expect(codes).toEqual([201, 201, 201, 429]);
  });

  it('lists only approved colleges, with search and no emails', async () => {
    const u = await createUser();
    signInAs(u);
    await post(input('pending.edu.in', 'Pending College'));
    await prisma.college.create({
      data: { slug: 'ok', name: 'Alpha Institute', status: 'APPROVED', domains: { create: { domain: 'alpha.edu.in' } } },
    });
    const all = await (await get()).json();
    expect(all.items.map((c: { name: string }) => c.name)).toEqual(['Alpha Institute']);
    expect(all.items[0]).toMatchObject({ domains: ['alpha.edu.in'], memberCount: 0 });
    expect(JSON.stringify(all)).not.toContain('@test.local');
    expect((await (await get('?q=zzz')).json()).items).toEqual([]);
    expect((await (await get('?q=alp')).json()).items).toHaveLength(1);
  });
});
