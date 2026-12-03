import { describe, it, expect } from 'vitest';
import { runInSandbox } from './sandbox';
import { getChallengePublic, listChallengesPublic } from './index';
import { CHALLENGES, findChallenge } from './testbank';
import type { CodingChallenge } from './types';

const challenge: CodingChallenge = {
  id: 'test-sum',
  title: 'Sum',
  prompt: 'sum(nums)',
  entry: 'sum',
  skill: 'js-modern',
  starter: '',
  xp: 10,
  timeoutMs: 1000,
  tests: [
    { name: 'basic', args: [[1, 2, 3]], expected: 6, sample: true },
    { name: 'empty', args: [[]], expected: 0 },
  ],
};

describe('the sandbox verdict', () => {
  it('passes a correct solution', async () => {
    const r = await runInSandbox('function sum(n){return n.reduce((a,b)=>a+b,0)}', challenge);
    expect(r.passed).toBe(true);
    expect(r.passedCount).toBe(2);
    expect(r.score).toBe(100);
  });

  it('fails a wrong one rather than trusting the submission', async () => {
    const r = await runInSandbox('function sum(){return 999}', challenge);
    expect(r.passed).toBe(false);
    expect(r.passedCount).toBe(0);
  });

  it('scores a partially correct solution proportionally', async () => {
    // Correct for a non-empty array, wrong for the empty one.
    const r = await runInSandbox(
      'function sum(n){return n.length?n.reduce((a,b)=>a+b,0):1}',
      challenge
    );
    expect(r.passed).toBe(false);
    expect(r.passedCount).toBe(1);
    expect(r.score).toBe(50);
  });

  it('reports a syntax error instead of throwing', async () => {
    const r = await runInSandbox('function sum( {{{', challenge);
    expect(r.passed).toBe(false);
    expect(r.runtimeError).toBeTruthy();
  });

  it('survives a submission that throws at call time', async () => {
    const r = await runInSandbox('function sum(){throw new Error("boom")}', challenge);
    expect(r.passed).toBe(false);
    expect(r.results.every((t) => !t.pass)).toBe(true);
  });
}, 20_000);

describe('the sandbox boundary', () => {
  it('denies access to Node globals', async () => {
    const r = await runInSandbox(
      'function sum(){ return typeof require + "," + typeof process + "," + typeof globalThis.fetch }',
      {
        ...challenge,
        tests: [
          { name: 'isolated', args: [[]], expected: 'undefined,undefined,undefined', sample: true },
        ],
      }
    );
    expect(r.passed).toBe(true);
  });

  it('kills an infinite loop instead of hanging the request', async () => {
    const r = await runInSandbox('function sum(){ while(true){} }', {
      ...challenge,
      timeoutMs: 300,
      tests: [{ name: 'loop', args: [[]], expected: 0, sample: true }],
    });
    expect(r.passed).toBe(false);
  }, 15_000);
}, 30_000);

describe('what reaches the client', () => {
  it('never reveals a hidden test s expected value', () => {
    const pub = getChallengePublic('test-sum');
    expect(pub).toBeNull(); // not in the bank

    for (const c of listChallengesPublic()) {
      const full = findChallenge(c.id)!;
      const hidden = full.tests.filter((t) => !t.sample);
      expect(c.hiddenTestCount).toBe(hidden.length);
      // Every revealed case must be one that was explicitly marked as a sample.
      for (const s of c.sampleTests) {
        expect(full.tests.some((t) => t.sample && t.name === s.name)).toBe(true);
      }
    }
  });

  it('only returns detail for sample cases', async () => {
    const r = await runInSandbox('function sum(){return 0}', challenge);
    for (const result of r.results) {
      if (!result.sample) expect(result.detail).toBeUndefined();
    }
  });

  it('keeps every challenge in the bank gradeable', () => {
    expect(CHALLENGES.length).toBeGreaterThan(0);
    for (const c of CHALLENGES) {
      expect(c.tests.length).toBeGreaterThan(0);
      expect(c.tests.some((t) => t.sample)).toBe(true);
      expect(c.tests.some((t) => !t.sample)).toBe(true);
      expect(c.starter).toContain(c.entry);
    }
  });
}, 20_000);
