'use client';

/**
 * Everything the app knows about one learner, derived in one place.
 *
 * Before this existed the dashboard hardcoded its figures - "12 proven / 25
 * total" while the skill tree held 11 nodes, "540 xp this week" with no notion
 * of a week, "274 in your flock" with no flock. Every tile, chart and sentence
 * now reads from this snapshot, so two screens can never disagree and nothing
 * on screen is decoration pretending to be data.
 */
import { useMemo } from 'react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore, levelFromXp, xpIntoLevel, xpToNextLevel } from '@/store/progressStore';
import { useActivityLog } from '@/lib/activity/useActivity';
import { useSkillStore, primaryTree } from '@/store/skillStore';
import type { SkillNodeSummary, SkillTreeDTO } from '@/lib/skills/types';
import type { QuestDTO } from '@/lib/quests/rules';
import { useQuestStore } from '@/store/questStore';
import type { Course, Material } from '@/data/platform/content';
import {
  activeCount,
  dayKey,
  dayOf,
  isActive,
  lastDays,
  longestStreak,
  shiftDay,
  total,
  weekdayOf,
  type ActivityLog,
  type DayActivity,
} from '@/lib/platform/activity';

export interface CourseProgress {
  course: Course;
  materials: Material[];
  done: number;
  /** 0-100. */
  pct: number;
  minutesLeft: number;
  started: boolean;
  complete: boolean;
}

interface BranchProgress {
  /** The branch's slug: stable across databases, unlike its row id. */
  id: string;
  name: string;
  blurb: string;
  /** Nodes proven by assessment. */
  done: number;
  total: number;
  pct: number;
}

export interface NextStep {
  /** Plain-language instruction. */
  title: string;
  /** Why this, right now. */
  why: string;
  href: string;
  cta: string;
  /** Rough time cost so the ask is never open-ended. */
  minutes?: number;
}

export interface Snapshot {
  /** True until the learner has done literally anything. */
  isNewcomer: boolean;

  xp: number;
  level: number;
  levelPct: number;
  xpToNext: number;

  streak: number;
  bestStreak: number;
  /** Whether today already counts towards the streak. */
  activeToday: boolean;

  /** Oldest first, ending today. */
  week: { key: string; label: string; day: DayActivity }[];
  weekTotal: DayActivity;
  weekActiveDays: number;
  /** Same shape for the previous 7 days, for an honest comparison. */
  prevWeekTotal: DayActivity;

  nodes: {
    /** Proven by assessment. */
    done: number;
    /** Every lesson finished, so what follows is open. Includes `done`. */
    cleared: number;
    total: number;
    /** Unlocked, with lessons still to finish. */
    available: SkillNodeSummary[];
    pct: number;
  };
  branches: BranchProgress[];
  nextNode?: SkillNodeSummary;

  courses: {
    all: CourseProgress[];
    inProgress: CourseProgress[];
    completed: CourseProgress[];
    notStarted: CourseProgress[];
  };
  materials: {
    done: number;
    total: number;
    /** Lifetime minutes, from the activity log rather than the library. */
    minutesDone: number;
    minutesTotal: number;
  };

  proves: { passed: number; total: number };
  questsReady: number;
  /** Quests ever claimed, for the quests badge. */
  questsClaimed: number;
  questXpAvailable: number;

  nextStep: NextStep;
}

const DAY_LABEL = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function labelFor(key: string): string {
  return DAY_LABEL[weekdayOf(key)];
}

/**
 * Which nodes the learner has something left to do on right now. The server
 * has already decided each node's state; this only picks out the unlocked ones
 * whose lessons are not all finished. A node with every lesson done has
 * nothing more to study, so it is not offered again.
 */
export function availableNodes(tree: SkillTreeDTO | null): SkillNodeSummary[] {
  return (tree?.nodes ?? []).filter(
    (n) => (n.state === 'open' || n.state === 'in-progress') && !n.cleared
  );
}

function buildCourseProgress(
  courses: Course[],
  materials: Material[],
  doneMaterialIds: string[],
  completedCourseIds: string[]
): CourseProgress[] {
  return courses.map((course) => {
    const mats = materials.filter((m) => m.courseId === course.id);
    const done = mats.filter((m) => doneMaterialIds.includes(m.id)).length;
    const pct = mats.length ? Math.round((done / mats.length) * 100) : 0;
    const minutesLeft = mats
      .filter((m) => !doneMaterialIds.includes(m.id))
      .reduce((sum, m) => sum + m.minutes, 0);
    return {
      course,
      materials: mats,
      done,
      pct,
      minutesLeft,
      started: done > 0,
      complete: completedCourseIds.includes(course.id) || (mats.length > 0 && done === mats.length),
    };
  });
}

/** The quickest honest win: the shortest beginner course nobody has started. */
export function shortestStarter(notStarted: CourseProgress[]): CourseProgress | undefined {
  const minutes = (c: CourseProgress) => c.materials.reduce((sum, m) => sum + m.minutes, 0);
  const beginner = notStarted.filter((c) => c.course.level === 'beginner');
  const pool = beginner.length > 0 ? beginner : notStarted;
  return [...pool].sort((a, b) => minutes(a) - minutes(b))[0];
}

/** The single most useful thing to do next, in the learner's own words. */
function pickNextStep(args: {
  isNewcomer: boolean;
  inProgress: CourseProgress[];
  notStarted: CourseProgress[];
  nextNode?: SkillNodeSummary;
  questsReady: number;
  activeToday: boolean;
  streak: number;
}): NextStep {
  const { isNewcomer, inProgress, notStarted, nextNode, questsReady, activeToday, streak } = args;

  if (isNewcomer) {
    const first = shortestStarter(notStarted);
    return {
      title: first ? `Start with ${first.course.title}` : 'Take a skill test',
      why: first
        ? `${first.materials.length} lesson${first.materials.length === 1 ? '' : 's'}, worth ${first.course.xp} xp. Finishing it puts your first skill on the board.`
        : 'A skill test shows North what you already know, and passing it marks the skill as done.',
      href: first ? `/trace/course/${first.course.id}` : '/prove',
      cta: 'Start learning',
      minutes: first?.materials[0]?.minutes,
    };
  }

  if (questsReady > 0) {
    return {
      title: `${questsReady} quest${questsReady > 1 ? 's are' : ' is'} ready to claim`,
      why: 'You already did the work. Claim it before the day rolls over.',
      href: '/spark',
      cta: 'Claim XP',
    };
  }

  const resume = inProgress[0];
  if (resume) {
    return {
      title: `Finish ${resume.course.title}`,
      why: `${resume.done} of ${resume.materials.length} lessons done. About ${resume.minutesLeft} minutes left.`,
      href: `/trace/course/${resume.course.id}`,
      cta: 'Resume',
      minutes: resume.minutesLeft,
    };
  }

  if (nextNode) {
    const started = nextNode.state === 'in-progress';
    return {
      title: `${started ? 'Continue' : 'Start'} ${nextNode.name}`,
      why: started
        ? `${nextNode.lessonsDone} of ${nextNode.lessonsTotal} lessons done. Finishing them opens what comes next.`
        : `Everything it depends on is cleared, so this is open. Worth ${nextNode.xp} xp once proven.`,
      href: `/skills/${nextNode.slug}`,
      cta: started ? 'Continue' : 'Open the skill',
    };
  }

  if (!activeToday && streak > 0) {
    return {
      title: `Keep your ${streak}-day streak alive`,
      why: 'Nothing logged today yet. One lesson is enough to hold it.',
      href: '/trace',
      cta: 'Pick a course',
    };
  }

  return {
    title: 'Your path is clear for today',
    why: 'Everything open is done. Go deeper in the editor or look at where the field is heading.',
    href: '/dive',
    cta: 'Open the editor',
  };
}

export type LoadStatus = 'loading' | 'ready' | 'failed';

/** Whether the learner's progress is here, on its way, or not coming. */
export function loadStatus(s: { hydrated: boolean; loadFailed: boolean }): LoadStatus {
  if (s.hydrated) return 'ready';
  return s.loadFailed ? 'failed' : 'loading';
}

export function useLoadStatus(): LoadStatus {
  const hydrated = useProgressStore((s) => s.hydrated);
  const loadFailed = useProgressStore((s) => s.loadFailed);
  return loadStatus({ hydrated, loadFailed });
}

/** The one hook every zone uses to talk about the learner. */
export function useSnapshot(): Snapshot & { status: LoadStatus } {
  const status = useLoadStatus();
  const xp = useProgressStore((s) => s.xp);
  // The per-day log is the server's, not the browser's. See useActivityLog.
  const { activity, today: serverToday, questsClaimed, frozen } = useActivityLog();
  // Before the server answers the log is empty, and every figure drawn from it is gated on
  // useActivityStatus; the fallback day only keeps this builder total.
  const today = serverToday ?? dayKey();
  const tree = useSkillStore((s) => primaryTree(s.trees));
  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const quests = useQuestStore((s) => s.quests);
  const streak = useProgressStore((s) => s.streakDays);
  const serverLongest = useProgressStore((s) => s.longestStreak);

  const courses = useContentStore((s) => s.courses);
  const materials = useContentStore((s) => s.materials);

  const snap = useMemo(
    () =>
      buildSnapshot({
        xp,
        activity,
        tree,
        completedMaterialIds,
        completedCourseIds,
        quests,
        streak,
        longestStreak: serverLongest,
        frozen,
        courses,
        materials,
        today,
        questsClaimed,
      }),
    [
      xp,
      activity,
      tree,
      completedMaterialIds,
      completedCourseIds,
      quests,
      streak,
      serverLongest,
      frozen,
      courses,
      materials,
      today,
      questsClaimed,
    ]
  );
  return useMemo(() => ({ ...snap, status }), [snap, status]);
}

/** Pure builder - exported so it can be tested without React. */
export function buildSnapshot(input: {
  xp: number;
  activity: ActivityLog;
  /** The learner's tree as the server sent it, or null before it has loaded. */
  tree: SkillTreeDTO | null;
  completedMaterialIds: string[];
  completedCourseIds: string[];
  /** The server's quests; empty until they have loaded. */
  quests: QuestDTO[];
  streak: number;
  /** The server's longest streak; the log below is only a floor for it. */
  longestStreak?: number;
  /** IST days a freeze covered, which keep a logged run unbroken. */
  frozen?: string[];
  courses: Course[];
  materials: Material[];
  today?: string;
  /** Lifetime claims from the server's activity log. */
  questsClaimed?: number;
}): Snapshot {
  const {
    xp,
    activity,
    tree,
    completedMaterialIds,
    completedCourseIds,
    quests,
    streak,
    longestStreak: serverLongest = 0,
    frozen = [],
    courses,
    materials,
    today = dayKey(),
    questsClaimed = 0,
  } = input;

  const weekKeys = lastDays(7, today);
  // The seven days immediately before this week, so "vs last week" compares
  // equal-length windows rather than overlapping ones.
  const prevKeys = lastDays(7, shiftDay(weekKeys[0], -1));

  const all = buildCourseProgress(courses, materials, completedMaterialIds, completedCourseIds);
  const completed = all.filter((c) => c.complete);
  const inProgress = all.filter((c) => c.started && !c.complete).sort((a, b) => b.pct - a.pct);
  const notStarted = all.filter((c) => !c.started && !c.complete);

  const treeNodes = tree?.nodes ?? [];
  const nodesDone = treeNodes.filter((n) => n.state === 'done').length;
  const available = availableNodes(tree);
  // Something already begun comes first, then the shallowest, then the richest.
  const nextNode = [...available].sort(
    (a, b) =>
      Number(b.state === 'in-progress') - Number(a.state === 'in-progress') ||
      a.tier - b.tier ||
      b.xp - a.xp
  )[0];

  const branches: BranchProgress[] = (tree?.branches ?? []).map((b) => {
    const nodes = treeNodes.filter((n) => n.branchId === b.id);
    const done = nodes.filter((n) => n.state === 'done').length;
    return {
      id: b.slug,
      name: b.name,
      blurb: b.description,
      done,
      total: nodes.length,
      pct: nodes.length ? Math.round((done / nodes.length) * 100) : 0,
    };
  });

  const questsReady = quests.filter((q) => q.state === 'claimable').length;
  const questXpAvailable = quests
    .filter((q) => q.state !== 'claimed')
    .reduce((sum, q) => sum + q.reward, 0);

  const minutesTotal = materials.reduce((sum, m) => sum + m.minutes, 0);
  // Read minutes back off the activity log, not off the library. A lesson's
  // length is recorded the day it is ticked, so the total survives the library
  // being re-published with different ids.
  const minutesDone = Object.values(activity).reduce((sum, d) => sum + d.minutes, 0);

  const isNewcomer =
    xp === 0 &&
    completedMaterialIds.length === 0 &&
    treeNodes.every((n) => n.state === 'open' || n.state === 'locked');

  const activeToday = isActive(dayOf(activity, today));

  return {
    isNewcomer,
    xp,
    level: levelFromXp(xp),
    levelPct: xpIntoLevel(xp),
    xpToNext: xpToNextLevel(xp),
    streak,
    // The server's value can start below the log's (it began at the migration), so the log is a floor.
    bestStreak: Math.max(streak, serverLongest, longestStreak(activity, frozen)),
    activeToday,
    week: weekKeys.map((key) => ({ key, label: labelFor(key), day: dayOf(activity, key) })),
    weekTotal: total(activity, weekKeys),
    weekActiveDays: activeCount(activity, weekKeys),
    prevWeekTotal: total(activity, prevKeys),
    nodes: {
      done: nodesDone,
      cleared: treeNodes.filter((n) => n.cleared).length,
      total: treeNodes.length,
      available,
      pct: treeNodes.length ? Math.round((nodesDone / treeNodes.length) * 100) : 0,
    },
    branches,
    nextNode,
    courses: { all, inProgress, completed, notStarted },
    materials: {
      done: completedMaterialIds.length,
      total: materials.length,
      minutesDone,
      minutesTotal,
    },
    // A skill is proven when its test is passed, and the server marks the node done.
    proves: { passed: treeNodes.filter((n) => n.state === 'done').length, total: treeNodes.length },
    questsReady,
    questsClaimed,
    questXpAvailable,
    nextStep: pickNextStep({
      isNewcomer,
      inProgress,
      notStarted,
      nextNode,
      questsReady,
      activeToday,
      streak,
    }),
  };
}

/** `95` -> `1h 35m`. Used everywhere a duration is shown. */
export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}
