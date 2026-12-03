import { describe, expect, it } from 'vitest';
import {
  NO_FACTS,
  computeStandings,
  computeTiers,
  wouldCreateCycle,
  type GraphNode,
  type LearnerFacts,
} from './state';

// a -> b -> d, a -> c -> d, and e stands alone with no lessons.
const TREE: GraphNode[] = [
  { id: 'a', prerequisiteIds: [], lessonIds: ['a1', 'a2'] },
  { id: 'b', prerequisiteIds: ['a'], lessonIds: ['b1'] },
  { id: 'c', prerequisiteIds: ['a'], lessonIds: ['c1'] },
  { id: 'd', prerequisiteIds: ['b', 'c'], lessonIds: ['d1'] },
  { id: 'e', prerequisiteIds: [], lessonIds: [] },
];

const facts = (over: Partial<Record<keyof LearnerFacts, string[]>>): LearnerFacts => ({
  completedLessonIds: new Set(over.completedLessonIds),
  startedNodeIds: new Set(over.startedNodeIds),
  doneNodeIds: new Set(over.doneNodeIds),
  placedNodeIds: new Set(over.placedNodeIds),
});

const states = (f: LearnerFacts) =>
  Object.fromEntries([...computeStandings(TREE, f)].map(([id, s]) => [id, s.state]));

describe('computeStandings', () => {
  it('opens only the roots for someone who has done nothing', () => {
    expect(states(NO_FACTS)).toEqual({
      a: 'open',
      b: 'locked',
      c: 'locked',
      d: 'locked',
      e: 'open',
    });
  });

  it('marks a started node in progress', () => {
    expect(states(facts({ startedNodeIds: ['a'] })).a).toBe('in-progress');
  });

  it('marks a node in progress once one lesson is finished, without unlocking anything', () => {
    const s = states(facts({ completedLessonIds: ['a1'] }));
    expect(s.a).toBe('in-progress');
    expect(s.b).toBe('locked');
  });

  it('unlocks dependents when every lesson is finished, but does not call the node done', () => {
    const standings = computeStandings(TREE, facts({ completedLessonIds: ['a1', 'a2'] }));
    expect(standings.get('a')).toMatchObject({ state: 'in-progress', cleared: true });
    expect(standings.get('b')!.state).toBe('open');
    expect(standings.get('c')!.state).toBe('open');
    expect(standings.get('d')!.state).toBe('locked');
  });

  it('needs every prerequisite, and names the ones still missing', () => {
    const standings = computeStandings(TREE, facts({ completedLessonIds: ['a1', 'a2', 'b1'] }));
    expect(standings.get('d')).toMatchObject({ state: 'locked', blockedBy: ['c'] });
  });

  it('treats a passed assessment as done and as clearing, whatever the lessons say', () => {
    const standings = computeStandings(TREE, facts({ doneNodeIds: ['a'] }));
    expect(standings.get('a')).toMatchObject({ state: 'done', cleared: true, lessonsDone: 0 });
    expect(standings.get('b')!.state).toBe('open');
  });

  it('does not let starting a node skip its prerequisites', () => {
    expect(states(facts({ startedNodeIds: ['d'] })).d).toBe('locked');
  });

  it('never clears a node with no lessons by reading', () => {
    expect(computeStandings(TREE, NO_FACTS).get('e')!.cleared).toBe(false);
  });

  it('ignores a prerequisite that is no longer part of the tree', () => {
    const tree: GraphNode[] = [{ id: 'x', prerequisiteIds: ['retired'], lessonIds: ['x1'] }];
    expect(computeStandings(tree, NO_FACTS).get('x')!.state).toBe('open');
  });

  it('clears a placed node for its dependents without marking it done', () => {
    const standings = computeStandings(TREE, facts({ placedNodeIds: ['a'] }));
    expect(standings.get('a')).toMatchObject({ state: 'open', cleared: true });
    expect(standings.get('b')!.state).toBe('open');
  });

  it('never locks a placed node, whatever its prerequisites', () => {
    const standings = computeStandings(TREE, facts({ placedNodeIds: ['d'] }));
    expect(standings.get('d')).toMatchObject({ state: 'open', blockedBy: [] });
  });

  it('counts lessons', () => {
    const standing = computeStandings(TREE, facts({ completedLessonIds: ['a2', 'zzz'] })).get('a')!;
    expect(standing).toMatchObject({ lessonsDone: 1, lessonsTotal: 2 });
  });
});

describe('computeTiers', () => {
  it('puts each node one row below its deepest prerequisite', () => {
    expect(Object.fromEntries(computeTiers(TREE))).toEqual({ a: 0, b: 1, c: 1, d: 2, e: 0 });
  });

  it('returns instead of hanging when the data contains a loop', () => {
    const loop = [
      { id: 'p', prerequisiteIds: ['q'] },
      { id: 'q', prerequisiteIds: ['p'] },
    ];
    expect(computeTiers(loop).size).toBe(2);
  });
});

describe('wouldCreateCycle', () => {
  it('refuses a node as its own prerequisite', () => {
    expect(wouldCreateCycle(TREE, 'a', 'a')).toBe(true);
  });

  it('refuses an edge that points back up the tree', () => {
    expect(wouldCreateCycle(TREE, 'a', 'd')).toBe(true);
  });

  it('allows an edge that keeps the tree a tree', () => {
    expect(wouldCreateCycle(TREE, 'd', 'a')).toBe(false);
    expect(wouldCreateCycle(TREE, 'e', 'd')).toBe(false);
  });
});
