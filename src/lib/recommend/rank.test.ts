import { describe, expect, it } from 'vitest';
import { rankRecommendations, type RankInput } from './rank';
import type { SkillNodeSummary } from '@/lib/skills/types';

function node(id: string, over: Partial<SkillNodeSummary> = {}): SkillNodeSummary {
  return {
    id,
    slug: id,
    name: id,
    description: '',
    branchId: null,
    difficulty: 'beginner',
    estimatedHours: 5,
    xp: 100,
    tier: 0,
    prerequisiteIds: [],
    state: 'open',
    cleared: false,
    lessonsDone: 0,
    lessonsTotal: 2,
    placed: false,
    claimedLevel: null,
    ...over,
  };
}

const run = (nodes: SkillNodeSummary[], over: Partial<RankInput> = {}) =>
  rankRecommendations({ nodes, branches: [], interests: [], track: [], claimed: {}, ...over });
const ids = (r: ReturnType<typeof run>) => r.map((x) => x.nodeId);

describe('rankRecommendations', () => {
  it('never offers a locked or done node', () => {
    const r = run([node('a', { state: 'locked' }), node('b', { state: 'done' }), node('c')]);
    expect(ids(r)).toEqual(['c']);
  });

  it('matches an interest word only where a word begins', () => {
    const r = run(
      [node('a', { name: 'Context switching' }), node('b', { name: 'Next.js routing' })],
      { interests: ['Web Development'] }
    );
    expect(ids(r)).toEqual(['b', 'a']);
    expect(r[0].reason).toBe('Matches your interest in web');
    expect(r[1].reason).toBe('Ready for you now');
  });

  it('puts the saved track first, in track order, with its reason', () => {
    const r = run([node('a'), node('b'), node('c', { state: 'in-progress' })], { track: ['b', 'a'] });
    expect(ids(r)).toEqual(['b', 'a', 'c']);
    expect(r[0].reason).toBe('On your track');
  });

  it('ignores a track entry that is not a candidate', () => {
    expect(ids(run([node('a'), node('b', { state: 'locked' })], { track: ['b'] }))).toEqual(['a']);
  });

  it('puts in-progress before open', () => {
    const r = run([node('a', { estimatedHours: 1 }), node('b', { state: 'in-progress' })]);
    expect(ids(r)).toEqual(['b', 'a']);
    expect(r[0].reason).toBe('You started this');
  });

  it('prefers a node that matches an interest', () => {
    const r = run([node('a'), node('b', { name: 'SQL basics' })], { interests: ['Data Science'] });
    expect(ids(r)).toEqual(['b', 'a']);
    expect(r[0].reason).toBe('Matches your interest in data');
  });

  it('matches an interest through the branch', () => {
    const r = run([node('a'), node('b', { branchId: 'br' })], {
      interests: ['Machine Learning'],
      branches: [{ id: 'br', slug: 'ai-layer', name: 'AI', description: '' }],
    });
    expect(ids(r)[0]).toBe('b');
  });

  it('prefers the node that unlocks more, counting transitive dependents', () => {
    const nodes = [
      node('a'),
      node('hub'),
      node('x', { state: 'locked', prerequisiteIds: ['hub'] }),
      node('y', { state: 'locked', prerequisiteIds: ['x'] }),
      node('z', { state: 'locked', prerequisiteIds: ['a'] }),
    ];
    const r = run(nodes);
    expect(ids(r)).toEqual(['hub', 'a']);
    expect(r[0].reason).toBe('Leads to 2 more skills');
    expect(r[1].reason).toBe('Leads to 1 more skill');
  });

  it('ranks a node the learner claims to know at advanced lower', () => {
    const r = run([node('a'), node('b')], { claimed: { a: 'advanced' } });
    expect(ids(r)).toEqual(['b', 'a']);
  });

  it('ranks a node harder than the learner is ready for lower', () => {
    expect(ids(run([node('a', { difficulty: 'advanced' }), node('b')]))).toEqual(['b', 'a']);
  });

  it('breaks ties by fewer hours, then id, and is deterministic', () => {
    const nodes = [node('c', { estimatedHours: 3 }), node('b', { estimatedHours: 1 }), node('a', { estimatedHours: 1 })];
    expect(ids(run(nodes))).toEqual(['a', 'b', 'c']);
    expect(ids(run([...nodes].reverse()))).toEqual(['a', 'b', 'c']);
  });

  it('honours the limit', () => {
    expect(run([node('a'), node('b'), node('c')], { limit: 2 })).toHaveLength(2);
  });

  it('orders rules: track beats in-progress beats score', () => {
    const nodes = [
      node('hi', { name: 'SQL' }),
      node('started', { state: 'in-progress' }),
      node('tracked'),
    ];
    expect(ids(run(nodes, { interests: ['Database'], track: ['tracked'] }))).toEqual(['tracked', 'started', 'hi']);
  });
});
