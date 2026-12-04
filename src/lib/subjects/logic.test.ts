import { describe, expect, it } from 'vitest';
import { FOLLOW_CAP, atCap, groupTopics, nextSlugs, splitSubjects } from './logic';
import type { SkillNodeSummary } from '@/lib/skills/types';
import type { SubjectSummary } from './service';

const s = (slug: string, followed = false): SubjectSummary => ({
  slug, name: slug, description: '', category: 'cs', owner: 'platform', topics: 1, passed: 0, followed,
});

describe('subject follow logic', () => {
  it('adds and removes without duplicates', () => {
    expect(nextSlugs(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(nextSlugs(['a', 'b'], 'b', true)).toEqual(['a', 'b']);
    expect(nextSlugs(['a', 'b'], 'a', false)).toEqual(['b']);
    expect(nextSlugs(['a'], 'x', false)).toEqual(['a']);
  });
  it('caps at the server limit', () => {
    expect(atCap(FOLLOW_CAP - 1)).toBe(false);
    expect(atCap(FOLLOW_CAP)).toBe(true);
  });
  it('splits by the intended set, not the server flag', () => {
    const { mine, others } = splitSubjects([s('a', true), s('b')], ['b']);
    expect(mine.map((x) => x.slug)).toEqual(['b']);
    expect(others.map((x) => x.slug)).toEqual(['a']);
  });
  it('handles the empty edges', () => {
    expect(nextSlugs(['a'], 'a', false)).toEqual([]);
    expect(nextSlugs([], 'a', true)).toEqual(['a']);
    expect(atCap(FOLLOW_CAP + 3)).toBe(true);
    const { mine, others } = splitSubjects([s('a')], ['gone']);
    expect(mine).toEqual([]);
    expect(others.map((x) => x.slug)).toEqual(['a']);
  });
  it('groups topics into units, skipping empty ones', () => {
    const n = (id: string, branchId: string | null, tier: number) => ({ id, name: id, branchId, tier }) as SkillNodeSummary;
    const units = groupTopics({
      branches: [
        { id: 'u1', slug: 'u1', name: 'Unit 1', description: '' },
        { id: 'u2', slug: 'u2', name: 'Empty', description: '' },
      ],
      nodes: [n('b', 'u1', 2), n('a', 'u1', 1), n('x', null, 0), n('y', 'missing', 0)],
    });
    expect(units.map((u) => u.id)).toEqual(['u1', 'none']);
    expect(units[0].nodes.map((x) => x.id)).toEqual(['a', 'b']);
    expect(units[1].nodes.map((x) => x.id)).toEqual(['x', 'y']);
  });
});
