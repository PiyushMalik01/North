import { describe, expect, it } from 'vitest';
import { FULL, blendAttributes, signalsFromRow, type SignalRow, type Signals } from './attributes';

const base = { depth: 40, execution: 60, consistency: 50, collaboration: 50, clarity: 20 };
const none: Signals = {
  depth: { score: 100, evidence: 0 },
  execution: { score: 100, evidence: 0 },
  consistency: { score: 100, evidence: 0 },
  collaboration: { score: 100, evidence: 0 },
  clarity: { score: 100, evidence: 0 },
};
const empty: SignalRow = {
  passedTests: 0, testMean: null, echoes: 0, echoCorrect: 0, codingSections: 0, codingPassed: 0,
  challenges: 0, activeDays: 0, historyDays: 0, socialPoints: 0, awards: 0, hubs: 0,
  reasoningSections: 0, reasoningMean: null, explained: 0, clearAwards: 0,
};

describe('blendAttributes', () => {
  it('returns the base untouched with no evidence', () => {
    expect(blendAttributes(base, none)).toEqual(base);
  });

  it('returns the signal at full evidence and beyond', () => {
    const full = { ...none, depth: { score: 90, evidence: FULL.depth }, clarity: { score: 90, evidence: FULL.clarity * 5 } };
    const out = blendAttributes(base, full);
    expect(out.depth).toBe(90);
    expect(out.clarity).toBe(90);
  });

  it('goes halfway at half the evidence and rounds to an integer', () => {
    const half = { ...none, depth: { score: 90, evidence: FULL.depth / 2 }, execution: { score: 31, evidence: FULL.execution / 2 } };
    const out = blendAttributes(base, half);
    expect(out.depth).toBe(65);
    expect(out.execution).toBe(46); // 60 + (31 - 60) / 2 = 45.5
  });

  it('stays within 0 and 100', () => {
    const wild = { ...none, depth: { score: 500, evidence: 99 }, clarity: { score: -500, evidence: 99 } };
    const out = blendAttributes(base, wild);
    expect(out.depth).toBe(100);
    expect(out.clarity).toBe(0);
  });
});

describe('signalsFromRow', () => {
  it('has no evidence for a learner with no rows', () => {
    const s = signalsFromRow(empty, 0);
    expect(Object.values(s).every((a) => a.evidence === 0)).toBe(true);
    expect(blendAttributes(base, s)).toEqual(base);
  });

  it('lowers collaboration for negative social points, never below 0', () => {
    const s = signalsFromRow({ ...empty, socialPoints: -500 }, 0);
    expect(s.collaboration.evidence).toBe(500);
    expect(blendAttributes(base, s).collaboration).toBe(0);
    expect(blendAttributes(base, signalsFromRow({ ...empty, socialPoints: -3 }, 0)).collaboration).toBeLessThan(50);
  });

  it('lets a first award raise collaboration', () => {
    const out = blendAttributes(base, signalsFromRow({ ...empty, awards: 1 }, 0));
    expect(out.collaboration).toBeGreaterThan(50);
  });
});
