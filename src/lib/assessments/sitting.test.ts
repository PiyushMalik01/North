import { describe, expect, it } from 'vitest';
import { bossRow, clockText, resultKicker, sittingPhase, sittingSecondsLeft } from './sitting';
import type { AttemptDTO, BossEntry } from './types';

const boss = (o: Partial<BossEntry>): BossEntry => ({
  branch: { slug: 'b', name: 'B' },
  tree: 't',
  state: 'ready',
  remaining: 0,
  nextAt: null,
  attemptId: null,
  best: null,
  defeatedAt: null,
  ...o,
});
const attempt = (o: Partial<AttemptDTO>): AttemptDTO => ({
  id: 'a',
  status: 'GRADED',
  startedAt: '2026-01-01T00:00:00Z',
  scorePercent: 50,
  passed: null,
  xpAwarded: 0,
  sections: [],
  ...o,
});

describe('sittingSecondsLeft', () => {
  const deadline = '2026-01-01T00:10:00Z';
  const at = Date.parse('2026-01-01T00:09:00Z');
  it('counts to the deadline and never goes below zero', () => {
    expect(sittingSecondsLeft(deadline, 0, at)).toBe(60);
    expect(sittingSecondsLeft(deadline, 0, at + 90_000)).toBe(0);
  });
  it('follows the server clock, not a wrong device clock', () => {
    // Device is an hour fast, server is correct: the offset cancels it.
    expect(sittingSecondsLeft(deadline, -3_600_000, at + 3_600_000)).toBe(60);
  });
});

describe('clockText', () => {
  it('formats minutes and hours', () => {
    expect(clockText(65)).toBe('1:05');
    expect(clockText(3725)).toBe('1:02:05');
  });
});

describe('bossRow', () => {
  const now = Date.parse('2026-01-02T00:00:00Z');
  it('says how many skills are left, singular and plural', () => {
    expect(bossRow(boss({ state: 'locked', remaining: 1 }), now).text).toContain('1 more skill to');
    expect(bossRow(boss({ state: 'locked', remaining: 3 }), now).text).toContain('3 more skills');
  });
  it('offers start, resume or nothing by state', () => {
    expect(bossRow(boss({ state: 'ready' }), now).action).toBe('start');
    expect(bossRow(boss({ state: 'running' }), now).action).toBe('resume');
    expect(bossRow(boss({ state: 'cooling', nextAt: '2026-01-03T00:00:00Z' }), now).action).toBeNull();
    expect(bossRow(boss({ state: 'defeated', best: 81.6 }), now).text).toContain('82%');
  });
  it('lets a cooldown that has passed start again', () => {
    expect(bossRow(boss({ state: 'cooling', nextAt: '2026-01-01T00:00:00Z' }), now).action).toBe('start');
  });
});

describe('sitting state', () => {
  it('sorts a fetched attempt onto its screen', () => {
    expect(sittingPhase(attempt({ type: 'MOCK', status: 'IN_PROGRESS', deadlineAt: 'x' }))).toBe('run');
    expect(sittingPhase(attempt({ type: 'MOCK' }))).toBe('result');
    expect(sittingPhase(attempt({}))).toBeNull();
  });
  it('words pass and fail only where there is a pass mark', () => {
    expect(resultKicker(attempt({ type: 'MOCK', passed: null })).text).toBe('Finished');
    expect(resultKicker(attempt({ type: 'BOSS', passed: true })).text).toBe('Boss defeated');
    expect(resultKicker(attempt({ type: 'BOSS', passed: false })).tone).toBe('salmon');
  });
});
