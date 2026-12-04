import { describe, expect, it } from 'vitest';
import { createTreeBody, innerSlug, prerequisitesOp, retireOp, scopeOf, topicCreateOp, topicUpdateOp, unitCreateOp, slugLengthProblem, slugRemaining, staffCollege, storedSlug, topicFields, topicsByUnit, type MeResponse } from './logic';

const me = (role: string, status = 'ACTIVE', college = 'APPROVED') =>
  ({ member: { role, status, college: { id: 'c1', name: 'Test College', slug: 'tc', status: college } } }) as MeResponse;

describe('staffCollege', () => {
  it('accepts active teachers and admins of an approved college only', () => {
    expect(staffCollege(me('TEACHER'))?.slug).toBe('tc');
    expect(staffCollege(me('COLLEGE_ADMIN'))?.id).toBe('c1');
    expect(staffCollege(me('STUDENT'))).toBeNull();
    expect(staffCollege(me('CLUB_OWNER'))).toBeNull();
    expect(staffCollege(me('TEACHER', 'PENDING'))).toBeNull();
    expect(staffCollege(me('TEACHER', 'ACTIVE', 'PENDING'))).toBeNull();
    expect(staffCollege({ member: null })).toBeNull();
    expect(staffCollege(null)).toBeNull();
  });
});

describe('slugs', () => {
  it('previews the stored slug and counts what is left', () => {
    expect(storedSlug('tc', 'maths')).toBe('tc-maths');
    expect(slugRemaining('tc', 'maths', 64)).toBe(64 - 2 - 1 - 5);
    expect(slugLengthProblem('tc', 'a'.repeat(62), 64)).toMatch(/at most 61/);
    expect(slugLengthProblem('tc', 'a'.repeat(61), 64)).toBeNull();
    expect(slugLengthProblem('x'.repeat(70), 'a', 64)).toMatch(/too long/);
  });
  it('makes a valid inner slug', () => {
    expect(innerSlug('Unit 1: Limits & Continuity!', 'ab12')).toBe('unit-1-limits-continuity-ab12');
    expect(innerSlug('!!!', 'ab12')).toBe('item-ab12');
  });
});

describe('topicFields', () => {
  const ok = { name: ' Limits ', description: 'About limits', whyNow: '', branchId: '', difficulty: 'beginner', estimatedHours: '2', syllabus: 'a\n\n b ' } as const;
  it('trims, maps empties to null and never carries xp', () => {
    expect(topicFields({ ...ok })).toEqual({ name: 'Limits', description: 'About limits', whyNow: null, branchId: null, difficulty: 'beginner', estimatedHours: 2, topics: ['a', 'b'] });
  });
  it('says what is wrong', () => {
    expect(topicFields({ ...ok, name: ' ' })).toMatch(/name/);
    expect(topicFields({ ...ok, estimatedHours: '0' })).toMatch(/hours/);
    expect(topicFields({ ...ok, syllabus: 'x'.repeat(81) })).toMatch(/80/);
  });
});

describe('operations and grouping', () => {
  it('builds bodies', () => {
    expect(createTreeBody({ slug: ' m ', name: 'M', description: 'D', category: 'C' }).tree.slug).toBe('m');
    expect(retireOp('n1', true)).toEqual({ op: 'node.retire', id: 'n1', retired: true });
  });
  it('splits topics by unit and keeps empty units', () => {
    const t = { branches: [{ id: 'b1', slug: 'u1', name: 'U1', description: '' }, { id: 'b2', slug: 'u2', name: 'U2', description: '' }], nodes: [{ id: 'n1', branchId: 'b1' }, { id: 'n2', branchId: null }] } as never;
    const g = topicsByUnit(t);
    expect(g.map((x) => [x.unit?.id ?? null, x.nodes.length])).toEqual([['b1', 1], ['b2', 0], [null, 1]]);
  });
});

describe('limits and shapes', () => {
  const base = { name: 'N', description: 'D', whyNow: '', branchId: '', difficulty: 'beginner', syllabus: '' } as const;
  it('checks hours at the edges', () => {
    expect(topicFields({ ...base, estimatedHours: '0.5' })).toMatchObject({ estimatedHours: 0.5 });
    expect(topicFields({ ...base, estimatedHours: '500' })).toMatchObject({ estimatedHours: 500 });
    expect(topicFields({ ...base, estimatedHours: '500.1' })).toMatch(/hours/);
    expect(topicFields({ ...base, estimatedHours: 'abc' })).toMatch(/hours/);
  });
  it('caps syllabus points at 20', () => {
    const pts = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`).join(String.fromCharCode(10));
    expect(typeof topicFields({ ...base, estimatedHours: '1', syllabus: pts(20) })).toBe('object');
    expect(topicFields({ ...base, estimatedHours: '1', syllabus: pts(21) })).toMatch(/20/);
  });
  it('trims the typed slug before counting', () => {
    expect(storedSlug('tc', ' ab ')).toBe('tc-ab');
    expect(slugRemaining('tc', 'a'.repeat(61), 64)).toBe(0);
    expect(slugRemaining('tc', ` ${'a'.repeat(61)} `, 64)).toBe(0);
    expect(slugRemaining('tc', 'a'.repeat(62), 64)).toBe(-1);
  });
  it('builds operation bodies', () => {
    const f = { name: 'T', description: 'D', whyNow: null, branchId: null, difficulty: 'beginner' as const, estimatedHours: 1, topics: [] as string[] };
    expect(topicCreateOp('t1', f, 'ab12')).toEqual({ op: 'node.create', data: { treeId: 't1', slug: 't-ab12', ...f } });
    expect(topicUpdateOp('n1', f)).toEqual({ op: 'node.update', id: 'n1', data: f });
    expect(prerequisitesOp('n1', ['a', 'b'])).toEqual({ op: 'node.setPrerequisites', id: 'n1', prerequisiteIds: ['a', 'b'] });
    expect(unitCreateOp('t1', ' Unit 1 ', 'ab12')).toEqual({ op: 'branch.create', data: { treeId: 't1', slug: 'unit-1-ab12', name: 'Unit 1', description: 'Unit 1' } });
  });
  it('puts a topic with an unknown unit last, and scopes failures', () => {
    const t = { branches: [{ id: 'b1', slug: 'u', name: 'U', description: '' }], nodes: [{ id: 'n1', branchId: 'gone' }] } as never;
    expect(topicsByUnit(t).map((g) => [g.unit?.id ?? null, g.nodes.length])).toEqual([['b1', 0], [null, 1]]);
    expect([scopeOf({ op: 'tree.update' }), scopeOf({ op: 'branch.create' }), scopeOf({ op: 'node.create' }), scopeOf({ op: 'node.retire', id: 'n1' })]).toEqual(['tree', 'unit', 'node.create', 'node:n1']);
  });
});
