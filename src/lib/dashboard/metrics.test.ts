import { describe, it, expect } from 'vitest';
import { buildSnapshot, formatMinutes, availableNodes, shortestStarter } from './metrics';
import { traceNodes } from '@/data/platform/trace';
import { contentSeed } from '@/data/platform/content';
import type { ActivityLog } from '@/lib/platform/activity';

const TODAY = '2026-08-20';

function snap(overrides: Partial<Parameters<typeof buildSnapshot>[0]> = {}) {
  return buildSnapshot({
    xp: 0,
    activity: {},
    completedNodeIds: [],
    completedMaterialIds: [],
    completedCourseIds: [],
    passedAssessmentIds: [],
    claimedQuestIds: [],
    questSteps: {},
    streak: 0,
    courses: contentSeed.courses,
    materials: contentSeed.materials,
    today: TODAY,
    ...overrides,
  });
}

describe('a brand new learner', () => {
  const s = snap();

  it('is flagged as a newcomer', () => {
    expect(s.isNewcomer).toBe(true);
  });

  it('reports zero for everything it cannot evidence', () => {
    expect(s.xp).toBe(0);
    expect(s.nodes.done).toBe(0);
    expect(s.weekTotal.xp).toBe(0);
    expect(s.materials.minutesDone).toBe(0);
    expect(s.proves.passed).toBe(0);
  });

  it('still knows the size of the path, so the ask is concrete', () => {
    expect(s.nodes.total).toBe(traceNodes.length);
    expect(s.courses.all.length).toBe(contentSeed.courses.length);
  });

  it('points at a real first course rather than a generic prompt', () => {
    expect(s.nextStep.href).toMatch(/^\/trace\/course\//);
    expect(s.nextStep.cta).toBe('Start learning');
  });
});

describe('node availability', () => {
  it('opens only the roots when nothing is done', () => {
    const open = availableNodes([]);
    expect(open.every((n) => n.deps.length === 0)).toBe(true);
    expect(open.length).toBeGreaterThan(0);
  });

  it('opens a node once every prerequisite is complete', () => {
    const css = traceNodes.find((n) => n.id === 'css')!;
    expect(availableNodes([]).map((n) => n.id)).not.toContain('css');
    expect(availableNodes(css.deps).map((n) => n.id)).toContain('css');
  });

  it('never re-offers a node that is already done', () => {
    expect(availableNodes(['html']).map((n) => n.id)).not.toContain('html');
  });
});

describe('a learner mid-way through', () => {
  const activity: ActivityLog = {
    '2026-08-18': { xp: 100, materials: 2, proves: 0, quests: 0, minutes: 30 },
    '2026-08-19': { xp: 50, materials: 1, proves: 1, quests: 0, minutes: 15 },
    '2026-08-20': { xp: 80, materials: 3, proves: 0, quests: 1, minutes: 25 },
  };
  const s = snap({
    xp: 1230,
    activity,
    streak: 3,
    completedNodeIds: ['html', 'css'],
    passedAssessmentIds: ['quiz-html'],
    completedMaterialIds: ['m-html-1', 'm-html-2'],
  });

  it('is no longer a newcomer', () => {
    expect(s.isNewcomer).toBe(false);
  });

  it('derives level and remaining xp from the same total', () => {
    expect(s.level).toBe(3);
    expect(s.xpToNext).toBe(270);
    expect(s.level * 500 - s.xpToNext).toBe(s.xp);
  });

  it('sums the week from the activity log, not from a constant', () => {
    expect(s.weekTotal.xp).toBe(230);
    expect(s.weekTotal.materials).toBe(6);
    expect(s.weekActiveDays).toBe(3);
  });

  it('counts lifetime minutes off the log so it survives a content re-publish', () => {
    expect(s.materials.minutesDone).toBe(70);
  });

  it('reports node progress consistently with the branch breakdown', () => {
    expect(s.nodes.done).toBe(2);
    expect(s.branches.reduce((sum, b) => sum + b.done, 0)).toBe(s.nodes.done);
    expect(s.branches.reduce((sum, b) => sum + b.total, 0)).toBe(s.nodes.total);
  });

  it('marks today as active and offers the next open node', () => {
    expect(s.activeToday).toBe(true);
    expect(s.nextNode).toBeDefined();
    expect(['js', 'react-basics']).toContain(s.nextNode!.id);
  });

  it('compares against the previous seven days, not an overlapping window', () => {
    expect(s.prevWeekTotal.xp).toBe(0);
  });
});

describe('course progress', () => {
  // Two of CS50x's five materials, so the course is genuinely part-done.
  const s = snap({ completedMaterialIds: ['m-cs50x-1', 'm-cs50x-2'] });

  it('splits the library into started, finished and untouched', () => {
    const all = s.courses.all.length;
    expect(
      s.courses.inProgress.length + s.courses.completed.length + s.courses.notStarted.length,
    ).toBe(all);
  });

  it('treats a partly-ticked course as in progress', () => {
    const started = s.courses.all.find((c) => c.course.id === 'c-cs50x')!;
    expect(started.started).toBe(true);
    expect(started.complete).toBe(false);
    expect(started.pct).toBeGreaterThan(0);
    expect(started.pct).toBeLessThan(100);
  });

  it('resumes the started course rather than suggesting a new one', () => {
    expect(s.nextStep.cta).toBe('Resume');
    expect(s.nextStep.href).toBe('/trace/course/c-cs50x');
  });
});

describe('shortestStarter', () => {
  it('prefers the shortest beginner course', () => {
    const s = snap();
    const pick = shortestStarter(s.courses.notStarted)!;
    expect(pick.course.level).toBe('beginner');
    const minutes = (c: typeof pick) => c.materials.reduce((sum, m) => sum + m.minutes, 0);
    const otherBeginners = s.courses.notStarted.filter((c) => c.course.level === 'beginner');
    for (const other of otherBeginners) {
      expect(minutes(pick)).toBeLessThanOrEqual(minutes(other));
    }
  });
});

describe('formatMinutes', () => {
  it('reads the way a person would say it', () => {
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(95)).toBe('1h 35m');
    expect(formatMinutes(-5)).toBe('0m');
  });
});
