import { describe, expect, it } from 'vitest';
import { band, readiness } from './readiness';

const row = (n: number) => ({ depth: n, execution: n, consistency: n, clarity: n, collaboration: n, attributesAt: new Date() });

describe('readiness', () => {
  it('is null until attributes were derived', () => {
    expect(readiness({ ...row(90), attributesAt: null })).toBeNull();
    expect(readiness(null)).toBeNull();
  });
  it('weights the axes and stays within 0 to 100', () => {
    expect(readiness(row(80))).toBe(80);
    expect(readiness({ ...row(0), depth: 100 })).toBe(35);
  });
  it('bands scores', () => {
    expect([band(0), band(45), band(70), band(100)]).toEqual([0, 1, 2, 3]);
  });
});
