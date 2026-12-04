import { describe, expect, it } from 'vitest';
import {
  answersPayload,
  attemptStep,
  clampMark,
  formatLeft,
  milestone,
  msLeft,
  paperStatusLine,
  unansweredCount,
} from './logic';

const qs = [
  { id: 'a', kind: 'CHOICE' as const },
  { id: 'b', kind: 'WRITTEN' as const },
  { id: 'c', kind: 'CHOICE' as const },
];

describe('msLeft', () => {
  const c = { deadlineAt: '2026-01-01T10:10:00Z', serverNow: '2026-01-01T10:00:00Z', receivedAt: 1000 };
  it('uses the server gap, not the device date', () => {
    expect(msLeft(c, 1000)).toBe(600_000);
    expect(msLeft(c, 61_000)).toBe(540_000);
  });
  it('is zero when the server is already past the deadline', () => {
    expect(msLeft({ ...c, serverNow: '2026-01-01T10:20:00Z' }, 2000)).toBe(0);
  });
  it('never goes below zero or up when the device clock steps back', () => {
    expect(msLeft(c, 5_000_000)).toBe(0);
    expect(msLeft(c, 0)).toBe(600_000);
  });
});

describe('formatting', () => {
  it('formats and rounds up', () => {
    expect(formatLeft(61_000)).toBe('01:01');
    expect(formatLeft(3_725_000)).toBe('1:02:05');
    expect(formatLeft(500)).toBe('00:01');
  });
  it('announces only at thresholds', () => {
    expect(milestone(700_000)).toBe('');
    expect(milestone(590_000)).toBe(milestone(400_000));
    expect(milestone(0)).toBe('Time is up.');
  });
});

describe('answers', () => {
  it('counts unanswered, blank text and null choice included', () => {
    expect(unansweredCount(qs, { a: 0, b: '  ', c: null })).toBe(2);
    expect(unansweredCount(qs, { a: 0, b: 'x', c: 2 })).toBe(0);
  });
  it('drops unknown ids and cuts long text', () => {
    const p = answersPayload(qs, { a: 1, b: 'x'.repeat(10), z: 3 }, 4);
    expect(p).toEqual({ a: 1, b: 'xxxx' });
  });
});

describe('attemptStep', () => {
  const paper = { questions: qs };
  it('picks the step', () => {
    expect(attemptStep({ status: 'IN_PROGRESS', paper })).toBe('run');
    expect(attemptStep({ status: 'GRADED', paper, selfMarks: null })).toBe('mark');
    expect(attemptStep({ status: 'GRADED', paper, selfMarks: { b: 2 } })).toBe('review');
    expect(attemptStep({ status: 'GRADED', paper: { questions: [qs[0]] } })).toBe('review');
  });
  it('treats empty marks as unmarked, a zero mark as marked, and a timed-out attempt like a handed-in one', () => {
    expect(attemptStep({ status: 'GRADED', paper, selfMarks: {} })).toBe('mark');
    expect(attemptStep({ status: 'GRADED', paper, selfMarks: { b: 0 } })).toBe('review');
    expect(attemptStep({ status: 'GRADED', paper, selfMarks: null, ...{ timedOut: true } })).toBe('mark');
  });
});

describe('clampMark', () => {
  it('bounds and cleans', () => {
    expect(clampMark('7', 5)).toBe(5);
    expect(clampMark('-2', 5)).toBe(0);
    expect(clampMark('', 5)).toBeNull();
    expect(clampMark('abc', 5)).toBeNull();
    expect(clampMark('0', 5)).toBe(0);
    expect(clampMark('3', 0)).toBe(0);
    expect(clampMark('2.9', 5)).toBe(2);
  });
});

describe('paperStatusLine', () => {
  const base = { score: null, maxScore: null, choiceMarks: 4, runningAttemptId: null };
  it('says what is true', () => {
    expect(paperStatusLine({ ...base, score: 3, maxScore: 4 })).toContain('3 of 4');
    expect(paperStatusLine({ ...base, runningAttemptId: 'x' })).toBe('In progress');
    expect(paperStatusLine({ ...base, choiceMarks: 0, score: 0, maxScore: 0 })).toContain('Written questions only');
    expect(paperStatusLine(base)).toBe('Not attempted yet');
  });
});
