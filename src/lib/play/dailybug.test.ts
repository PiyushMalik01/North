import { describe, expect, it } from 'vitest';
import { bugRefFor } from '@/lib/play/dailybug';

const POOL = ['a', 'b', 'c', 'd', 'e'];

describe('bugRefFor', () => {
  it('plays every bug once per round, then starts a fresh round', () => {
    const round = (n: number) => Array.from({ length: POOL.length }, (_, i) => bugRefFor(n * POOL.length + i + 1, POOL));
    expect([...round(0)].sort()).toEqual(POOL);
    expect([...round(1)].sort()).toEqual(POOL);
  });

  it('is the same for everyone on the same number', () => {
    expect(bugRefFor(12, POOL)).toBe(bugRefFor(12, POOL));
  });
});
