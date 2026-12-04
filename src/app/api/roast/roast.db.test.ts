import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { GET } from './route';

const roast = (id: string) => GET(getRequest(`/api/roast?submission=${id}`), NO_PARAMS);

async function submission(userId: string, data: { passed?: boolean; language?: string | null; source?: string } = {}) {
  return prisma.codeSubmission.create({
    data: {
      userId,
      challengeId: 'c1',
      source: data.source ?? 'var total = 1;\nconsole.log(total);',
      language: data.language === undefined ? 'javascript' : data.language,
      passed: data.passed ?? true,
    },
  });
}

describe('GET /api/roast', () => {
  it('roasts the learner own passing JavaScript, the same way twice', async () => {
    const user = await createUser();
    signInAs(user);
    const row = await submission(user.id);
    const res = await roast(row.id);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.clean).toBe(false);
    expect(body.lines.map((l: { rule: string; line: number }) => [l.rule, l.line])).toEqual([
      ['var', 1],
      ['console-log', 2],
    ]);
    expect(await (await roast(row.id)).json()).toEqual(body);
  });

  it('is clean for tidy code', async () => {
    const user = await createUser();
    signInAs(user);
    const row = await submission(user.id, { source: 'const total = items.length;' });
    expect(await (await roast(row.id)).json()).toMatchObject({ clean: true, lines: [] });
  });

  it('answers 404 for another learner or a missing id, 409 for a fail or another language', async () => {
    const owner = await createUser();
    const other = await createUser();
    const mine = await submission(owner.id);
    signInAs(other);
    expect((await roast(mine.id)).status).toBe(404);
    expect((await roast('nope')).status).toBe(404);
    signInAs(owner);
    expect((await roast((await submission(owner.id, { passed: false })).id)).status).toBe(409);
    expect((await roast((await submission(owner.id, { language: 'python' })).id)).status).toBe(409);
    expect((await roast((await submission(owner.id, { language: null })).id)).status).toBe(409);
    expect((await GET(getRequest('/api/roast'), NO_PARAMS)).status).toBe(400);
    signOut();
    expect((await roast(mine.id)).status).toBe(401);
  });
});
