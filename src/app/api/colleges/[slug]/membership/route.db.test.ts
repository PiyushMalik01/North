import { describe, expect, it } from 'vitest';
import type { College } from '@prisma/client';
import { POST } from './route';
import { createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { createCollege } from '@/test/db/college-members';

const join = (slug: string) => POST(jsonRequest(`/api/colleges/${slug}/membership`, {}), { params: Promise.resolve({ slug }) });

describe('POST /api/colleges/[slug]/membership', () => {
  it('needs a session and an approved college', async () => {
    const pending: College = await createCollege('p.edu', 'PENDING');
    expect((await join(pending.slug)).status).toBe(401);
    signInAs(await createUser());
    expect((await join(pending.slug)).status).toBe(404);
    expect((await join('no-such-college')).status).toBe(404);
  });

  it('joins PENDING, then 409 on a second join', async () => {
    const college = await createCollege('c.edu');
    signInAs(await createUser());
    const res = await join(college.slug);
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ status: 'PENDING', role: 'STUDENT' });
    expect((await join(college.slug)).status).toBe(409);
  });

  it('rate-limits joins to 10 a day', async () => {
    signInAs(await createUser());
    for (let i = 0; i < 10; i++) await join('missing');
    expect((await join('missing')).status).toBe(429);
  });
});
