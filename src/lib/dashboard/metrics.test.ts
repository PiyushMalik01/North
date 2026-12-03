import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildSnapshot,
  formatMinutes,
  availableNodes,
  shortestStarter,
  loadStatus,
} from './metrics';
import type { NodeState, SkillNodeSummary, SkillTreeDTO } from '@/lib/skills/types';
import { contentSeed } from '@/data/platform/content';
import type { ActivityLog } from '@/lib/platform/activity';

const TODAY = '2026-08-20';

/**
 * A tree as the server would send it. State is given, not derived: working it
 * out is the server's job, and the snapshot only reads it.
 */
function tree(states: Record<string, NodeState> = {}): SkillTreeDTO {
  const node = (
    slug: string,
    branchId: string,
    tier: number,
    prerequisiteIds: string[],
    fallback: NodeState
  ): SkillNodeSummary => {
    const state = states[slug] ?? fallback;
    return {
      id: slug,
      slug,
      name: slug.toUpperCase(),
      description: `About ${slug}`,
      branchId,
      difficulty: 'beginner',
      estimatedHours: 4,
      xp: 100 + tier * 50,
      tier,
      prerequisiteIds,
      state,
      cleared: state === 'done',
      lessonsDone: state === 'in-progress' ? 1 : 0,
      lessonsTotal: 3,
      placed: false,
      claimedLevel: null,
      dimmed: false,
      lastRecalledAt: null,
    };
  };
  const nodes = [
    node('html', 'b-core', 0, [], 'open'),
    node('css', 'b-core', 1, ['html'], 'locked'),
    node('js', 'b-core', 1, ['html'], 'locked'),
    node('react', 'b-front', 2, ['js', 'css'], 'locked'),
  ];
  return {
    id: 't1',
    slug: 'web-development',
    name: 'Web Development',
    description: 'Test tree',
    kind: 'skill',
    branches: [
      { id: 'b-core', slug: 'core', name: 'Core', description: 'Fundamentals' },
      { id: 'b-front', slug: 'frontend-stack', name: 'Frontend Stack', description: 'React' },
    ],
    nodes,
    totals: {
      nodes: nodes.length,
      done: nodes.filter((n) => n.state === 'done').length,
      cleared: nodes.filter((n) => n.cleared).length,
    },
  };
}

function snap(overrides: Partial<Parameters<typeof buildSnapshot>[0]> = {}) {
  return buildSnapshot({
    xp: 0,
    activity: {},
    tree: tree(),
    completedMaterialIds: [],
    completedCourseIds: [],
    quests: [],
    streak: 0,
    courses: contentSeed.courses,
    materials: contentSeed.materials,
    today: TODAY,
    ...overrides,
  });
}

describe('bestStreak', () => {
  it('takes the server longest streak over a shorter log-derived run', () => {
    const activity = { [TODAY]: { xp: 10, minutes: 0, materials: 1, proves: 0, quests: 0 } };
    expect(snap({ activity, streak: 1, longestStreak: 12 }).bestStreak).toBe(12);
    expect(snap({ activity, streak: 1 }).bestStreak).toBe(1);
  });
});

describe('the week of day keys', () => {
  afterEach(() => vi.restoreAllMocks());

  it('never reads the browser zone, so any zone gets the same keys and labels', () => {
    const local = [
      'getDate',
      'getDay',
      'getMonth',
      'getFullYear',
      'getHours',
      'setDate',
      'getTimezoneOffset',
    ] as const;
    for (const m of local) {
      vi.spyOn(Date.prototype, m).mockImplementation(() => {
        throw new Error(`read the local zone via ${m}`);
      });
    }
    const week = snap().week;
    expect(week.map((d) => d.key)).toEqual([
      '2026-08-14',
      '2026-08-15',
      '2026-08-16',
      '2026-08-17',
      '2026-08-18',
      '2026-08-19',
      '2026-08-20',
    ]);
    expect(week.map((d) => d.label).join('')).toBe('FSSMTWT');
  });
});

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
    expect(s.nodes.total).toBe(4);
    expect(s.courses.all.length).toBe(contentSeed.courses.length);
  });

  it('points at a real first course rather than a generic prompt', () => {
    expect(s.nextStep.href).toMatch(/^\/trace\/course\//);
    expect(s.nextStep.cta).toBe('Start learning');
  });
});

describe('node availability', () => {
  it('offers only what the server says is unlocked', () => {
    expect(availableNodes(tree()).map((n) => n.slug)).toEqual(['html']);
  });

  it('offers a node that is in progress alongside the open ones', () => {
    const open = availableNodes(tree({ html: 'in-progress', css: 'open' }));
    expect(open.map((n) => n.slug)).toEqual(['html', 'css']);
  });

  it('does not offer a node whose lessons are all finished', () => {
    const t = tree({ html: 'in-progress', css: 'open' });
    t.nodes[0] = { ...t.nodes[0], cleared: true, lessonsDone: 3 };
    expect(availableNodes(t).map((n) => n.slug)).toEqual(['css']);
    expect(snap({ tree: t }).nextNode?.slug).toBe('css');
  });

  it('never re-offers a node that is already proven', () => {
    expect(availableNodes(tree({ html: 'done' })).map((n) => n.slug)).not.toContain('html');
  });

  it('offers nothing, and counts nothing, before the tree has loaded', () => {
    expect(availableNodes(null)).toEqual([]);
    const s = snap({ tree: null });
    expect(s.nodes).toMatchObject({ done: 0, total: 0, pct: 0 });
    expect(s.branches).toEqual([]);
    expect(s.nextNode).toBeUndefined();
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
    tree: tree({ html: 'done', css: 'done', js: 'in-progress', react: 'locked' }),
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
    expect(s.nextNode!.slug).toBe('js');
  });

  it('names branches by slug and counts only proven nodes in them', () => {
    expect(s.branches.map((b) => [b.id, b.done, b.total])).toEqual([
      ['core', 2, 3],
      ['frontend-stack', 0, 1],
    ]);
    expect(s.nodes.pct).toBe(50);
  });

  it('compares against the previous seven days, not an overlapping window', () => {
    expect(s.prevWeekTotal.xp).toBe(0);
  });
});

describe('active today', () => {
  it.each([
    ['a prove', { xp: 0, materials: 0, proves: 1, quests: 0, minutes: 0 }],
    ['a quest', { xp: 0, materials: 0, proves: 0, quests: 1, minutes: 0 }],
  ])('counts a day whose only activity is %s', (_label, day) => {
    const s = snap({ activity: { [TODAY]: day }, streak: 3 });
    expect(s.activeToday).toBe(true);
    expect(s.nextStep.title).not.toMatch(/streak alive/);
  });

  it('is not active on a day with an empty row', () => {
    const s = snap({
      activity: { [TODAY]: { xp: 0, materials: 0, proves: 0, quests: 0, minutes: 0 } },
    });
    expect(s.activeToday).toBe(false);
  });
});

describe('course progress', () => {
  // Two of CS50x's five materials, so the course is genuinely part-done.
  const s = snap({ completedMaterialIds: ['m-cs50x-1', 'm-cs50x-2'] });

  it('splits the library into started, finished and untouched', () => {
    const all = s.courses.all.length;
    expect(
      s.courses.inProgress.length + s.courses.completed.length + s.courses.notStarted.length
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

describe('quests', () => {
  const quest = (state: 'open' | 'claimable' | 'claimed', reward: number) => ({
    key: `q-${state}-${reward}`,
    title: 'Quest',
    description: '',
    reward,
    period: 'daily' as const,
    progress: 0,
    target: 1,
    state,
    resetsAt: null,
  });

  it('counts only what the server says is claimable, and sums what is left to earn', () => {
    const s = snap({ quests: [quest('claimable', 40), quest('open', 60), quest('claimed', 200)] });
    expect(s.questsReady).toBe(1);
    expect(s.questXpAvailable).toBe(100);
  });

  it('reports nothing before the quests have loaded', () => {
    expect(snap().questsReady).toBe(0);
    expect(snap().questXpAvailable).toBe(0);
  });
});

describe('loadStatus', () => {
  it('is loading until progress arrives, and failed only after a failed load', () => {
    expect(loadStatus({ hydrated: false, loadFailed: false })).toBe('loading');
    expect(loadStatus({ hydrated: false, loadFailed: true })).toBe('failed');
    expect(loadStatus({ hydrated: true, loadFailed: false })).toBe('ready');
  });
});
