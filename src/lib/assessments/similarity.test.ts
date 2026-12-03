import { describe, expect, it } from 'vitest';
import { fingerprint, similarity } from '@/lib/assessments/similarity';

const reduceSum = `function sumArray(nums) {
  return nums.reduce((total, n) => total + n, 0);
}`;

const renamed = `// adds things up
function sumArray(values) {

  /* body */
  return values.reduce((acc, v) =>   acc + v,   0);
}`;

const loopSum = `function sumArray(nums) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    total += nums[i];
  }
  return total;
}`;

describe('code similarity', () => {
  it('scores identical code as 1', () => {
    expect(similarity(fingerprint(reduceSum), fingerprint(reduceSum))).toBe(1);
  });

  it('ignores names, whitespace and comments', () => {
    expect(similarity(fingerprint(reduceSum), fingerprint(renamed))).toBe(1);
  });

  it('keeps two different solutions of one task well apart', () => {
    expect(similarity(fingerprint(reduceSum), fingerprint(loopSum))).toBeLessThan(0.6);
  });

  it('scores empty input as 0', () => {
    expect(similarity([], fingerprint(reduceSum))).toBe(0);
    expect(similarity(fingerprint(''), fingerprint(''))).toBe(0);
  });

  it('keeps every hash inside the signed 32-bit range', () => {
    for (const h of fingerprint(reduceSum + loopSum)) {
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(-(2 ** 31));
      expect(h).toBeLessThan(2 ** 31);
    }
  });
});
