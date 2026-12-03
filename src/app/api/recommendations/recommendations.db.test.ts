import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { PUT } from './track/route';
import { GET as getPlan } from './plan/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const put = (nodeIds: unknown) =>
  PUT(
    new Request('http://localhost/api/recommendations/track', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nodeIds }),
    }),
    NO_PARAMS
  );

describe('recommendations', () => {
  it('requires a session', async () => {
    signOut();
    expect((await put([])).status).toBe(401);
    expect((await GET(getRequest('/api/recommendations'), NO_PARAMS)).status).toBe(401);
  });

  it('saves a track in order, puts it first, and clears it', async () => {
    const { first, second, third } = await createSkillTree();
    const user = await createUser();
    signInAs(user);

    const res = await put([third.id, first.id]);
    expect(res.status).toBe(200);
    const row = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(row.track).toEqual([third.id, first.id]);

    const body = await (await GET(getRequest('/api/recommendations'), NO_PARAMS)).json();
    expect(body.track.map((t: { nodeId: string }) => t.nodeId)).toEqual([third.id, first.id]);
    // Only the root is open for a new learner, so `second` and `third` are never recommended.
    expect(body.recommendations.map((r: { nodeId: string }) => r.nodeId)).toEqual([first.id]);
    expect(body.recommendations[0]).toMatchObject({ slug: 'first', reason: 'On your track', state: 'open' });
    expect(second.id).toBeTruthy();

    expect((await put([])).status).toBe(200);
    expect((await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } })).track).toEqual([]);
  });

  it('rejects unknown ids, retired nodes, duplicates and more than 30', async () => {
    const { first, second } = await createSkillTree();
    const { first: hidden } = await createSkillTree({ published: false });
    await prisma.skillNode.update({ where: { id: second.id }, data: { retiredAt: new Date() } });
    signInAs(await createUser());

    expect((await put(['nope'])).status).toBe(400);
    expect((await put([hidden.id])).status).toBe(400);
    expect((await put([second.id])).status).toBe(400);
    expect((await put([first.id, first.id])).status).toBe(400);
    expect((await put(Array.from({ length: 31 }, (_, i) => `n${i}`))).status).toBe(400);
  });
});

describe('plan', () => {
  it('requires a session', async () => {
    signOut();
    expect((await getPlan(getRequest('/api/recommendations/plan'), NO_PARAMS)).status).toBe(401);
  });

  it('buckets a seeded tree and moves nodes earlier with more weekly hours', async () => {
    const { first, second, third } = await createSkillTree();
    const user = await createUser();
    signInAs(user);
    const read = async () => (await getPlan(getRequest('/api/recommendations/plan'), NO_PARAMS)).json();

    // Nodes are 2 hours each, so 6 hours total; the default of 6 a week takes 1 week.
    const assumed = await read();
    expect(assumed).toMatchObject({ weeklyHours: 6, assumedHours: true, totalHours: 6, weeks: 1 });
    expect(assumed.buckets[0].nodes.map((n: { nodeId: string }) => n.nodeId)).toEqual([first.id, second.id, third.id]);

    await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, weeklyHours: 1 },
      update: { weeklyHours: 1 },
    });
    const slow = await read();
    expect(slow).toMatchObject({ weeklyHours: 1, assumedHours: false, weeks: 6 });
    expect(slow.buckets[0].nodes).toHaveLength(2);
    expect(slow.buckets[1].nodes).toHaveLength(1);
  });
});
