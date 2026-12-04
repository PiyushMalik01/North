import { describe, expect, it } from 'vitest';
import { FOLLOW_CAP, atCap, nextSlugs, splitSubjects } from './logic';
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
});
