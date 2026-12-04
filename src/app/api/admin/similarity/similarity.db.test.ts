import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { GET as list } from './route';
import { GET as pair } from './[id]/route';

describe('admin similarity queue', () => {
  it('lists flagged passes above the threshold with both sides, admins only', async () => {
    const a = await createUser();
    const b = await createUser();
    const first = await prisma.codeSubmission.create({
      data: { userId: a.id, challengeId: 'sum-list', source: 'const s = (xs) => xs.reduce((a, b) => a + b, 0);', fingerprint: [1, 2, 3] },
    });
    const copy = await prisma.codeSubmission.create({
      data: {
        userId: b.id,
        challengeId: 'sum-list',
        source: 'const t = (ys) => ys.reduce((p, q) => p + q, 0);',
        fingerprint: [1, 2, 3],
        similarity: 0.95,
        similarToId: first.id,
      },
    });
    await prisma.codeSubmission.create({
      data: { userId: b.id, challengeId: 'sum-list', source: 'x', fingerprint: [9], similarity: 0.2, similarToId: first.id },
    });

    signInAs(b);
    expect((await list(getRequest('/api/admin/similarity'), NO_PARAMS)).status).toBe(403);

    signInAs(await createUser('ADMIN'));
    const body = await (await list(getRequest('/api/admin/similarity?min=0.6'), NO_PARAMS)).json();
    expect(body.items.map((i: { id: string }) => i.id)).toEqual([copy.id]);

    const p = await (await pair(getRequest('/x'), { params: Promise.resolve({ id: copy.id }) })).json();
    expect(p.submission.source).toContain('ys.reduce');
    expect(p.matched.source).toContain('xs.reduce');
  });
});
