import { describe, it, expect } from 'vitest';
import { summarize, formatGpa, isGrade } from './grades';
import { parseHHMM, formatHHMM, isoWeekday, daysUntil, relativeDue } from './time';
import { subjectInput, slotInput, taskInput, normalizeCode } from './schemas';

describe('grade arithmetic', () => {
  it('weights grade points by credits', () => {
    // (10*4 + 8*3) / 7 = 64 / 7 = 9.142857
    const s = summarize([
      { credits: 4, grade: 'O' },
      { credits: 3, grade: 'A' },
    ]);
    expect(s.gpa).toBe(9.14);
    expect(s.gradedCredits).toBe(7);
  });

  it('leaves ungraded subjects out of the average but counts their credits', () => {
    const s = summarize([
      { credits: 4, grade: 'A+' },
      { credits: 3, grade: null },
    ]);
    expect(s.gpa).toBe(9);
    expect(s.totalCredits).toBe(7);
    expect(s.gradedCredits).toBe(4);
  });

  it('counts an F toward the average but not toward earned credits', () => {
    const s = summarize([
      { credits: 4, grade: 'O' },
      { credits: 4, grade: 'F' },
    ]);
    expect(s.gpa).toBe(5);
    expect(s.earnedCredits).toBe(4);
  });

  it('returns null rather than zero when nothing is graded', () => {
    expect(summarize([{ credits: 3, grade: null }]).gpa).toBeNull();
    expect(summarize([]).gpa).toBeNull();
    expect(formatGpa(null)).toBe('-');
    expect(formatGpa(8)).toBe('8.00');
  });

  it('ignores grades that are not on the scale', () => {
    expect(isGrade('Z')).toBe(false);
    expect(summarize([{ credits: 3, grade: 'Z' }]).gpa).toBeNull();
  });
});

describe('time helpers', () => {
  it('round-trips 24h times', () => {
    expect(parseHHMM('09:30')).toBe(570);
    expect(formatHHMM(570)).toBe('09:30');
    expect(parseHHMM('23:59')).toBe(1439);
  });

  it('rejects malformed times', () => {
    for (const bad of ['24:00', '9:30', '12:60', 'noon', '']) expect(parseHHMM(bad)).toBeNull();
  });

  it('numbers weekdays Monday-first', () => {
    expect(isoWeekday(new Date(2026, 10, 9))).toBe(1); // a Monday
    expect(isoWeekday(new Date(2026, 10, 15))).toBe(7); // a Sunday
  });

  it('counts calendar days, not 24h periods', () => {
    const now = new Date(2026, 10, 9, 23, 0);
    expect(daysUntil(new Date(2026, 10, 10, 1, 0), now)).toBe(1);
    expect(relativeDue(new Date(2026, 10, 9, 8, 0), now)).toBe('Today');
    expect(relativeDue(new Date(2026, 10, 14), now)).toBe('In 5 days');
    expect(relativeDue(new Date(2026, 10, 7), now)).toBe('2 days ago');
  });
});

describe('input validation', () => {
  it('normalizes course codes so papers match regardless of spacing or case', () => {
    expect(normalizeCode(' cs 301 ')).toBe('CS301');
    expect(
      subjectInput.parse({ semesterId: 's', name: 'DSA', code: 'cs-301', credits: 4 }).code
    ).toBe('CS-301');
  });

  it('rejects grades off the scale and impossible credits', () => {
    expect(() =>
      subjectInput.parse({ semesterId: 's', name: 'X', code: 'X1', credits: 0 })
    ).toThrow();
    expect(() =>
      subjectInput.parse({ semesterId: 's', name: 'X', code: 'X1', credits: 3, grade: 'A++' })
    ).toThrow();
  });

  it('turns HH:MM into minutes and refuses a class that ends before it starts', () => {
    const ok = slotInput.parse({ subjectId: 's', weekday: 1, start: '09:00', end: '10:00' });
    expect(ok.startMinute).toBe(540);
    expect(ok.endMinute).toBe(600);
    expect(() =>
      slotInput.parse({ subjectId: 's', weekday: 1, start: '10:00', end: '09:00' })
    ).toThrow();
    expect(() =>
      slotInput.parse({ subjectId: 's', weekday: 8, start: '09:00', end: '10:00' })
    ).toThrow();
  });

  it('requires a real due date on tasks', () => {
    expect(() => taskInput.parse({ kind: 'EXAM', title: 'Mid-sem', dueAt: 'soon' })).toThrow();
    const t = taskInput.parse({
      kind: 'EXAM',
      title: 'Mid-sem',
      dueAt: '2026-11-20T09:00:00.000Z',
    });
    expect(t.dueAt).toBeInstanceOf(Date);
  });
});
