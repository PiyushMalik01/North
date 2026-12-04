import { describe, expect, it } from 'vitest';
import type { AssessmentSummary } from '@/lib/assessments/types';
import { actionLabel, stateLine, testState } from './testState';

const summary = (over: Partial<AssessmentSummary> = {}): AssessmentSummary => ({
  name: 'Arrays',
  hasTest: true,
  passPercent: 70,
  sections: [],
  best: null,
  attempt: null,
  latest: null,
  ...over,
});

describe('testState', () => {
  it('says locked, and what to finish first, before anything else', () => {
    const state = testState('locked', summary({ best: { scorePercent: 90, passed: true } }), ['HTTP']);
    expect(state).toEqual({ kind: 'locked', blockers: ['HTTP'] });
    expect(stateLine(state)).toBe('Finish HTTP first');
    expect(actionLabel(state)).toBeNull();
  });

  it('is not attempted when nothing has been sat', () => {
    expect(testState('open', summary(), [])).toEqual({ kind: 'new' });
    expect(actionLabel({ kind: 'new' })).toBe('Start test');
  });

  it('offers to resume a running attempt', () => {
    const state = testState('open', summary({ attempt: { id: 'a', status: 'IN_PROGRESS' } }), []);
    expect(state.kind).toBe('resume');
    expect(actionLabel(state)).toBe('Resume');
  });

  it('shows waiting for review ahead of an older best score', () => {
    const state = testState(
      'in-progress',
      summary({ attempt: { id: 'a', status: 'PENDING_REVIEW' }, best: { scorePercent: 50, passed: false } }),
      []
    );
    expect(state.kind).toBe('waiting');
  });

  it('shows a pass and a miss with the rounded best score, both retakeable', () => {
    const passed = testState('done', summary({ best: { scorePercent: 82.4, passed: true } }), []);
    const below = testState('open', summary({ best: { scorePercent: 41, passed: false } }), []);
    expect(passed).toEqual({ kind: 'passed', score: 82 });
    expect(below).toEqual({ kind: 'below', score: 41 });
    expect(actionLabel(passed)).toBe('Retake');
    expect(actionLabel(below)).toBe('Retake');
  });

  it('says so when a skill has no test', () => {
    const state = testState('open', summary({ hasTest: false }), []);
    expect(state.kind).toBe('none');
    expect(actionLabel(state)).toBeNull();
  });
});
