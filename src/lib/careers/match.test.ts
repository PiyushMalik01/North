import { describe, expect, it } from 'vitest';
import { roleMatch, skillDemand } from './match';

describe('roleMatch', () => {
  it('weights proven skills by how central they are', () => {
    expect(
      roleMatch([
        { weight: 3, state: 'done' },
        { weight: 1, state: 'open' },
      ])
    ).toBe(75);
    expect(
      roleMatch([
        { weight: 3, state: 'in-progress' },
        { weight: 1, state: 'done' },
      ])
    ).toBe(25);
  });

  it('is zero for no skills and never rounds up to a match not earned', () => {
    expect(roleMatch([])).toBe(0);
    expect(
      roleMatch([
        { weight: 1, state: 'done' },
        { weight: 1, state: 'open' },
        { weight: 1, state: 'open' },
      ])
    ).toBe(33);
  });
});

describe('skillDemand', () => {
  const s = (id: string, weight: number) => ({
    nodeId: id,
    slug: id,
    name: id.toUpperCase(),
    weight,
    state: 'open' as const,
  });

  it('ranks skills by weighted demand, the top at 100, and counts core roles', () => {
    const out = skillDemand([
      { slug: 'fe', title: 'Frontend', demand: 90, skills: [s('react', 3), s('css', 2)] },
      { slug: 'be', title: 'Backend', demand: 60, skills: [s('sql', 3), s('react', 1)] },
    ]);
    expect(out.map((r) => r.slug)).toEqual(['react', 'css', 'sql']);
    expect(out[0]).toMatchObject({ demand: 100, coreIn: 1 });
    expect(out[0].roles.map((r) => r.slug)).toEqual(['fe', 'be']);
    // sql: 60 x 3/3 = 60 against react's 90 + 60 x 1/3 = 110.
    expect(out[2].demand).toBe(55);
  });

  it('handles no roles', () => {
    expect(skillDemand([])).toEqual([]);
  });
});
