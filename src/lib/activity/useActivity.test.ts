import { describe, it, expect } from 'vitest';
import { toActivityLog, toEvents, kindOf, describeAction } from './useActivity';
import type { ActivityDay, ActivityEntry } from '@/app/api/activity/route';

const day = (over: Partial<ActivityDay> & { day: string }): ActivityDay => ({
  xp: 0,
  minutes: 0,
  materials: 0,
  proves: 0,
  quests: 0,
  ...over,
});

describe('toActivityLog', () => {
  it('drops days with nothing on them, so "days active" stays honest', () => {
    const log = toActivityLog([
      day({ day: '2026-08-20', xp: 40, minutes: 25, materials: 2 }),
      day({ day: '2026-08-21' }),
    ]);

    expect(Object.keys(log)).toEqual(['2026-08-20']);
  });

  it('carries every figure the dashboard reads', () => {
    const log = toActivityLog([
      day({ day: '2026-08-20', xp: 40, minutes: 25, materials: 2, proves: 1, quests: 3 }),
    ]);

    expect(log['2026-08-20']).toEqual({
      xp: 40,
      minutes: 25,
      materials: 2,
      proves: 1,
      quests: 3,
    });
  });

  it('keeps a day that earned time but no XP', () => {
    const log = toActivityLog([day({ day: '2026-08-20', minutes: 15 })]);
    expect(log['2026-08-20']?.minutes).toBe(15);
  });

  it('is empty for an account that has done nothing', () => {
    expect(toActivityLog([])).toEqual({});
    expect(toActivityLog([day({ day: '2026-08-20' })])).toEqual({});
  });
});

describe('toEvents', () => {
  const entry = (over: Partial<ActivityEntry>): ActivityEntry => ({
    id: 'a1',
    action: 'course.completed',
    xpEarned: 120,
    details: { title: 'CS50x' },
    at: '2026-08-20T10:00:00.000Z',
    ...over,
  });

  it('describes an entry rather than showing its raw action', () => {
    const [event] = toEvents([entry({})]);
    expect(event.text).toBe('Completed CS50x');
    expect(event.kind).toBe('course');
    expect(event.xp).toBe(120);
    expect(event.at).toBe(Date.parse('2026-08-20T10:00:00.000Z'));
  });

  it('preserves the server order', () => {
    const events = toEvents([entry({ id: 'a1' }), entry({ id: 'a2' })]);
    expect(events.map((e) => e.id)).toEqual(['a1', 'a2']);
  });
});

describe('kindOf', () => {
  it('maps each action family to the icon the trail draws', () => {
    expect(kindOf('material.completed')).toBe('material');
    expect(kindOf('course.completed')).toBe('course');
    expect(kindOf('assessment.passed')).toBe('prove');
    expect(kindOf('quest.claimed')).toBe('quest');
    expect(kindOf('node.completed')).toBe('node');
  });

  it('falls back rather than throwing on an action it has not seen', () => {
    expect(kindOf('something.new')).toBe('xp');
  });
});

describe('describeAction', () => {
  it('names the course when the server recorded a title', () => {
    expect(describeAction('course.completed', { title: 'CS50x' })).toBe('Completed CS50x');
  });

  it('still reads as a sentence when it did not', () => {
    expect(describeAction('course.completed', {})).toBe('Completed a course');
    expect(describeAction('course.completed', null)).toBe('Completed a course');
  });
});
