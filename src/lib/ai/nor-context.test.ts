import { describe, it, expect } from 'vitest';
import { renderNorSystemPrompt, type NorContext } from './nor-context';

const base: NorContext = {
  name: 'Piyush',
  isAdmin: false,
  xp: 1250,
  level: 3,
  rank: 'Explorer',
  streakDays: 6,
  goal: 'Ship an AI product',
  completedCourses: ['CS50x: Introduction to Computer Science'],
  inProgress: [
    { title: 'Hugging Face Agents Course', done: 3, total: 4, nextMaterial: 'Final assignment' },
  ],
  catalog: ['"CS50x" id=c-cs50x, by Harvard, level=beginner, 900xp'],
  notStartedCount: 8,
};

describe('renderNorSystemPrompt', () => {
  it('states the learner figures exactly, so the model has nothing to round', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toContain('1250 xp');
    expect(p).toContain('level 3');
    expect(p).toContain('rank Explorer');
    expect(p).toContain('6-day streak');
    expect(p).toContain('Ship an AI product');
  });

  it('carries progress, including the exact next material', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toContain('CS50x: Introduction to Computer Science');
    expect(p).toContain('Hugging Face Agents Course: 3 of 4 materials done.');
    expect(p).toContain('Final assignment');
  });

  it('declares the catalog closed, which is what stops an invented course', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toContain('CATALOG (1 courses, this is all of them)');
    expect(p).toContain('id=c-cs50x');
    expect(p).toMatch(/Never invent a course/i);
    expect(p).toMatch(/If it is not in CONTEXT, it does not exist/i);
  });

  it('names the zones that are not live, so it cannot describe them as working', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toContain('NOT BUILT YET');
    for (const zone of ['/prove', '/spark', '/drift', '/flare', '/ping', '/field']) {
      expect(p).toContain(zone);
    }
    // chart is live now: it must not be listed as unbuilt.
    expect(p.slice(p.indexOf('NOT BUILT YET'))).not.toContain('/chart');
  });

  it('forbids the machine syntax the onboarding prompt uses', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toMatch(/Never output option tags, data tags/i);
    expect(p).toMatch(/No markdown/i);
  });

  it('refuses to claim it can act on the learner behalf', () => {
    const p = renderNorSystemPrompt(base);
    expect(p).toMatch(/You cannot perform actions/i);
  });

  it('only offers admin routes to an admin', () => {
    expect(renderNorSystemPrompt(base)).not.toContain('/admin/users');
    expect(renderNorSystemPrompt({ ...base, isAdmin: true })).toContain('/admin/users');
  });

  it('says a missing goal is missing rather than leaving it blank', () => {
    const p = renderNorSystemPrompt({ ...base, goal: null });
    expect(p).toContain('not set yet');
  });

  it('describes an empty learner without implying progress', () => {
    const p = renderNorSystemPrompt({
      ...base,
      xp: 0,
      completedCourses: [],
      inProgress: [],
    });
    expect(p).toContain('Completed courses: none yet.');
    expect(p).toContain('In progress: nothing started.');
  });
});
