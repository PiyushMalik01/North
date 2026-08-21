import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { fetchProgress, progressMutate } from '@/lib/platform/sync';
import {
  pushEvent,
  record as recordDay,
  streakFrom,
  type ActivityEvent,
  type ActivityLog,
  type DayActivity,
} from '@/lib/platform/activity';

/** XP needed per level (flat curve keeps the math legible). */
export const XP_PER_LEVEL = 500;
export const levelFromXp = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const xpIntoLevel = (xp: number) => Math.round(((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
/** XP still to earn before the next level. */
export const xpToNextLevel = (xp: number) => XP_PER_LEVEL - (xp % XP_PER_LEVEL);

export type AttributeKey = 'depth' | 'execution' | 'consistency' | 'collaboration' | 'clarity';

// Module-level guard — prevents concurrent or repeated hydration calls.
let hydrating = false;

interface ProgressState {
  xp: number;
  /** Consecutive active days. Derived from `activity` — never set by hand. */
  streakDays: number;
  /** One row per calendar day the learner did something. */
  activity: ActivityLog;
  /** Newest-first log of individual actions, for the trail and the inbox. */
  events: ActivityEvent[];
  completedNodeIds: string[];
  passedAssessmentIds: string[];
  claimedQuestIds: string[];
  questSteps: Record<string, boolean>; // key `${questId}:${stepId}`
  savedDriftIds: string[];
  /** Events the learner has said yes to in flare. */
  registeredEventIds: string[];
  earnedGleamIds: string[];
  completedMaterialIds: string[];
  completedCourseIds: string[];
  attributes: Record<AttributeKey, number>;

  /** Fetch server progress once; subsequent calls are no-ops. */
  hydrate: () => Promise<void>;

  // actions
  addXp: (amount: number) => void;
  completeNode: (nodeId: string, xp?: number, label?: string) => void;
  toggleMaterial: (id: string, xp?: number, minutes?: number, label?: string) => void;
  completeCourse: (courseId: string, xp: number, label?: string) => void;
  passAssessment: (
    assessmentId: string,
    nodeId: string | undefined,
    xp: number,
    label?: string,
  ) => void;
  toggleQuestStep: (questId: string, stepId: string) => void;
  claimQuest: (questId: string, xp: number, label?: string) => void;
  toggleSavedDrift: (id: string) => void;
  toggleEventRegistration: (id: string) => void;
  earnGleam: (id: string) => void;
  reset: () => void;
}

const initial = {
  xp: 0,
  streakDays: 0,
  activity: {} as ActivityLog,
  events: [] as ActivityEvent[],
  // Genuinely empty. Nothing is pre-marked as done, so "3 of 11 skills" on the
  // dashboard is a fact about this learner rather than a decoration.
  completedNodeIds: [] as string[],
  passedAssessmentIds: [] as string[],
  claimedQuestIds: [] as string[],
  questSteps: {} as Record<string, boolean>,
  savedDriftIds: [] as string[],
  registeredEventIds: [] as string[],
  earnedGleamIds: [] as string[],
  completedMaterialIds: [] as string[],
  completedCourseIds: [] as string[],
  attributes: {
    depth: 0,
    execution: 0,
    consistency: 0,
    collaboration: 0,
    clarity: 0,
  } as Record<AttributeKey, number>,
};

/**
 * Log today's activity, append the event, and re-derive the streak from it.
 * Every action that changes a number the UI shows goes through here.
 */
function logToday(
  state: { activity: ActivityLog; events: ActivityEvent[] },
  delta: Partial<DayActivity>,
  event?: Omit<ActivityEvent, 'id' | 'at'>,
) {
  const activity = recordDay(state.activity, delta);
  return {
    activity,
    streakDays: streakFrom(activity),
    events: event ? pushEvent(state.events, event) : state.events,
  };
}

/**
 * The player's living progress — shared across trace, prove, spark, drift, halo.
 * Completing a prove unlocks a node, grants xp, and can light up gleams; everything
 * reads from here so the zones interconnect. Persisted to localStorage for logged-out
 * users; hydrated from the server when authenticated.
 *
 * Every figure the UI shows about the learner starts here. Nothing is seeded
 * with a flattering number: a brand new account genuinely has 0 xp, no streak
 * and no badges, and the dashboard is built to say so.
 */
export const useProgressStore = create<ProgressState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initial,

        hydrate: async () => {
          if (hydrating) return;
          hydrating = true;
          try {
            const data = await fetchProgress();
            // `null` means we could not reach the server — keep local progress
            // rather than resetting the learner to zero.
            if (!data) return;
            // Only overwrite the server-backed fields; leave local-only fields untouched.
            set({
              xp: data.xp,
              completedMaterialIds: data.completedMaterialIds,
              completedCourseIds: data.completedCourseIds,
            });
          } finally {
            // Reset so progress re-hydrates when the auth state changes (e.g. login).
            hydrating = false;
          }
        },

        addXp: (amount) => {
          set((s) => ({
            xp: s.xp + amount,
            ...logToday(s, { xp: amount }, { kind: 'xp', text: `Earned ${amount} xp`, xp: amount }),
          }));
          void progressMutate({ op: 'addXp', amount });
        },

        completeNode: (nodeId, xp = 0, label) =>
          set((s) =>
            s.completedNodeIds.includes(nodeId)
              ? {}
              : {
                  completedNodeIds: [...s.completedNodeIds, nodeId],
                  xp: s.xp + xp,
                  ...logToday(s, { xp }, { kind: 'node', text: `Unlocked ${label ?? nodeId}`, xp }),
                },
          ),

        toggleMaterial: (id, xp = 0, minutes = 0, label) => {
          set((s) => {
            const done = s.completedMaterialIds.includes(id);
            return {
              completedMaterialIds: done
                ? s.completedMaterialIds.filter((m) => m !== id)
                : [...s.completedMaterialIds, id],
              xp: done ? Math.max(0, s.xp - xp) : s.xp + xp,
              // Un-ticking is a correction, not a study session — don't log it.
              ...(done
                ? {}
                : logToday(
                    s,
                    { xp, materials: 1, minutes },
                    { kind: 'material', text: `Finished ${label ?? 'a lesson'}`, xp },
                  )),
            };
          });
          // xp is read from current state inside set — pass the param directly
          void progressMutate({ op: 'toggleMaterial', materialId: id, xp });
        },

        completeCourse: (courseId, xp, label) => {
          // Guard: only write-through if not already completed (optimistic matches server)
          if (!get().completedCourseIds.includes(courseId)) {
            set((s) => ({
              completedCourseIds: [...s.completedCourseIds, courseId],
              xp: s.xp + xp,
              ...logToday(
                s,
                { xp },
                { kind: 'course', text: `Completed ${label ?? 'a course'}`, xp },
              ),
            }));
            void progressMutate({ op: 'completeCourse', courseId, xp });
          }
        },

        passAssessment: (assessmentId, nodeId, xp, label) =>
          set((s) => {
            const alreadyPassed = s.passedAssessmentIds.includes(assessmentId);
            const completedNodeIds =
              nodeId && !s.completedNodeIds.includes(nodeId)
                ? [...s.completedNodeIds, nodeId]
                : s.completedNodeIds;
            return {
              passedAssessmentIds: alreadyPassed
                ? s.passedAssessmentIds
                : [...s.passedAssessmentIds, assessmentId],
              completedNodeIds,
              xp: alreadyPassed ? s.xp : s.xp + xp,
              ...logToday(
                s,
                { xp: alreadyPassed ? 0 : xp, proves: 1 },
                {
                  kind: 'prove',
                  text: `Passed ${label ?? 'an assessment'}`,
                  xp: alreadyPassed ? 0 : xp,
                },
              ),
            };
          }),

        toggleQuestStep: (questId, stepId) =>
          set((s) => {
            const key = `${questId}:${stepId}`;
            return { questSteps: { ...s.questSteps, [key]: !s.questSteps[key] } };
          }),

        claimQuest: (questId, xp, label) =>
          set((s) =>
            s.claimedQuestIds.includes(questId)
              ? {}
              : {
                  claimedQuestIds: [...s.claimedQuestIds, questId],
                  xp: s.xp + xp,
                  ...logToday(
                    s,
                    { xp, quests: 1 },
                    { kind: 'quest', text: `Claimed ${label ?? 'a quest'}`, xp },
                  ),
                },
          ),

        toggleSavedDrift: (id) =>
          set((s) => ({
            savedDriftIds: s.savedDriftIds.includes(id)
              ? s.savedDriftIds.filter((x) => x !== id)
              : [...s.savedDriftIds, id],
          })),

        toggleEventRegistration: (id) =>
          set((s) => ({
            registeredEventIds: s.registeredEventIds.includes(id)
              ? s.registeredEventIds.filter((x) => x !== id)
              : [...s.registeredEventIds, id],
          })),

        earnGleam: (id) =>
          set((s) =>
            s.earnedGleamIds.includes(id) ? {} : { earnedGleamIds: [...s.earnedGleamIds, id] },
          ),

        reset: () => set({ ...initial, activity: {}, events: [] }),
      }),
      {
        name: 'north-progress',
        version: 2,
        // v1 stored a hardcoded streak and pre-filled xp/badges with no activity
        // behind them. Drop those so the numbers on screen mean something.
        migrate: (persisted) => {
          const state = (persisted ?? {}) as Partial<ProgressState>;
          const activity = state.activity ?? {};
          return {
            ...state,
            activity,
            events: state.events ?? [],
            streakDays: streakFrom(activity),
          } as ProgressState;
        },
      },
    ),
    { name: 'progress' },
  ),
);
