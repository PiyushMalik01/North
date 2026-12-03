import { describe, expect, it } from 'vitest';
import { buildPlan, type PlanInput } from './plan';
import type { SkillNodeSummary } from '@/lib/skills/types';

function node(id: string, over: Partial<SkillNodeSummary> = {}): SkillNodeSummary {
  return {
    id,
    slug: id,
    name: id,
    description: '',
    branchId: null,
    difficulty: 'beginner',
    estimatedHours: 6,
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

const plan = (nodes: SkillNodeSummary[], over: Partial<PlanInput> = {}) =>
  buildPlan({ nodes, branches: [], interests: [], track: [], claimed: {}, weeklyHours: 6, ...over });
const flat = (p: ReturnType<typeof plan>) => p.buckets.flatMap((b) => b.nodes.map((n) => n.nodeId));
const sized = (id: string, hours: number) => node(id, { estimatedHours: hours });

describe('buildPlan', () => {
  it('orders by prerequisites, schedules locked nodes and skips done ones', () => {
    const p = plan([
      node('c', { state: 'locked', prerequisiteIds: ['b'] }),
      node('b', { state: 'locked', prerequisiteIds: ['a'] }),
      node('a'),
      node('z', { state: 'done' }),
    ]);
    expect(flat(p)).toEqual(['a', 'b', 'c']);
  });

  it('lets a saved track lead', () => {
    expect(flat(plan([node('a'), node('b'), node('c')], { track: ['c', 'b'] }))).toEqual(['c', 'b', 'a']);
  });

  it('puts a node that finishes exactly on an edge in that bucket', () => {
    const at = (hours: number) => plan([sized('a', hours)]).buckets.findIndex((b) => b.nodes.length > 0);
    expect(at(24)).toBe(0);
    expect(at(24.1)).toBe(1);
    expect(at(78)).toBe(1);
    expect(at(78.1)).toBe(2);
    expect(at(156)).toBe(2);
    expect(at(156.1)).toBe(3);
  });

  it('counts only the lessons not yet finished, never under an hour', () => {
    const p = plan([node('a', { estimatedHours: 8, lessonsDone: 1, lessonsTotal: 4, state: 'in-progress' }), node('b', { estimatedHours: 8, lessonsDone: 4, lessonsTotal: 4, cleared: true, state: 'in-progress' }), node('c', { estimatedHours: 3, lessonsTotal: 0 })]);
    const hours = Object.fromEntries(p.buckets.flatMap((b) => b.nodes).map((n) => [n.nodeId, n.hoursLeft]));
    expect(hours).toEqual({ a: 6, b: 1, c: 3 });
  });

  it('counts a placed node as one hour', () => {
    expect(plan([node('a', { placed: true, estimatedHours: 20 })]).totalHours).toBe(1);
  });

  it('assumes 6 hours when none are set, and more hours finish sooner', () => {
    const nodes = [sized('a', 30)];
    const slow = plan(nodes, { weeklyHours: null });
    expect(slow).toMatchObject({ weeklyHours: 6, assumedHours: true, weeks: 5 });
    expect(slow.buckets[1].nodes).toHaveLength(1);
    const fast = plan(nodes, { weeklyHours: 10 });
    expect(fast).toMatchObject({ assumedHours: false, weeks: 3 });
    expect(fast.buckets[0].nodes).toHaveLength(1);
  });

  it('is empty when nothing is left', () => {
    const p = plan([node('a', { state: 'done' })]);
    expect(p).toMatchObject({ totalHours: 0, weeks: 0 });
    expect(flat(p)).toEqual([]);
  });

  it('keeps nodes behind a prerequisite cycle in the later bucket', () => {
    const p = plan([
      node('a'),
      node('x', { state: 'locked', prerequisiteIds: ['y'] }),
      node('y', { state: 'locked', prerequisiteIds: ['x'] }),
      node('z', { state: 'locked', prerequisiteIds: ['x'] }),
    ]);
    expect(p.buckets[3].nodes.map((n) => n.nodeId)).toEqual(['x', 'y', 'z']);
    expect(flat(p)).toHaveLength(4);
    expect(p.totalHours).toBe(24);
    expect(p.buckets.reduce((sum, b) => sum + b.hours, 0)).toBe(24);
  });

  it('puts a placed node in a bucket with one hour', () => {
    const p = plan([node('a', { placed: true, estimatedHours: 20 })]);
    expect(p.buckets[0].nodes).toMatchObject([{ nodeId: 'a', hoursLeft: 1 }]);
    expect(p.buckets[0].hours).toBe(1);
  });

  it('falls back to 6 hours for an unusable weekly value', () => {
    expect(plan([node('a')], { weeklyHours: 0 })).toMatchObject({ weeklyHours: 6, assumedHours: true });
    expect(plan([node('a')], { weeklyHours: NaN })).toMatchObject({ weeklyHours: 6, assumedHours: true });
  });
});
