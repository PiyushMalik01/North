import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { fetchProgress, progressMutate, type ProgressResponse } from '@/lib/platform/sync';
import {
  NEUTRAL_ATTRIBUTES,
  XP_PER_LEVEL,
  levelFromXp,
  xpIntoLevel,
  xpToNextLevel,
  type AttributeKey,
  type Attributes,
} from '@/lib/progress/shared';

export { XP_PER_LEVEL, levelFromXp, xpIntoLevel, xpToNextLevel };
export type { AttributeKey };

/**
 * The player's progress.
 *
 * Two kinds of state live here:
 *
 *  - **server-owned** (xp, rank, streak, attributes, completed materials and
 *    courses) — read from `/api/progress` and never invented. Every write goes
 *    through the API, which decides the XP; the response replaces local state.
 *  - **local-only** (quest steps, saved drift items, assessments passed) — these
 *    have no backend yet, so they are kept in localStorage and are explicitly
 *    scoped to the account that produced them.
 *
 * Nothing here starts at a flattering number. A new user has zero XP, no
 * streak, and no badges, because that is true.
 */

export interface ServerProgress {
  xp: number;
  level: number;
  xpIntoLevel: number;
  rank: string;
  streakDays: number;
  goal: string | null;
  onboardingCompleted: boolean;
  attributes: Attributes;
  completedMaterialIds: string[];
  completedCourseIds: string[];
}

const EMPTY_SERVER: ServerProgress = {
  xp: 0,
  level: 1,
  xpIntoLevel: 0,
  rank: 'Newcomer',
  streakDays: 0,
  goal: null,
  onboardingCompleted: false,
  attributes: { ...NEUTRAL_ATTRIBUTES },
  completedMaterialIds: [],
  completedCourseIds: [],
};

interface LocalProgress {
  passedAssessmentIds: string[];
  claimedQuestIds: string[];
  questSteps: Record<string, boolean>; // key `${questId}:${stepId}`
  savedDriftIds: string[];
  earnedGleamIds: string[];
  /** Events the learner has said they are attending, in flare. */
  registeredEventIds: string[];
}

const EMPTY_LOCAL: LocalProgress = {
  passedAssessmentIds: [],
  claimedQuestIds: [],
  questSteps: {},
  savedDriftIds: [],
  earnedGleamIds: [],
  registeredEventIds: [],
};

interface ProgressState extends ServerProgress, LocalProgress {
  /** Which account the persisted local state belongs to. */
  ownerId: string | null;
  loading: boolean;
  hydrated: boolean;

  /** Pull the server snapshot for `userId`. Clears local state first if the
   *  persisted data belongs to a different account — otherwise one person's
   *  progress leaks into the next on a shared browser. */
  hydrate: (userId: string) => Promise<void>;
  /** Take a snapshot the server returned with some other write, so XP and
   *  streak update without a second request. */
  absorb: (snapshot: ProgressResponse) => void;
  /** Drop everything on sign-out. */
  clear: () => void;

  toggleMaterial: (materialId: string) => Promise<void>;
  completeCourse: (courseId: string) => Promise<void>;

  // local-only
  /** Remembers a practice quiz as passed. It does not touch the skill tree:
   *  a node's state is the server's to decide. */
  passAssessment: (assessmentId: string) => void;
  toggleQuestStep: (questId: string, stepId: string) => void;
  claimQuest: (questId: string) => void;
  toggleSavedDrift: (id: string) => void;
  toggleEventRegistration: (id: string) => void;
  earnGleam: (id: string) => void;
}

function applySnapshot(snapshot: ProgressResponse): ServerProgress {
  return {
    xp: snapshot.xp,
    level: snapshot.level,
    xpIntoLevel: snapshot.xpIntoLevel,
    rank: snapshot.rank,
    streakDays: snapshot.streakDays,
    goal: snapshot.goal,
    onboardingCompleted: snapshot.onboardingCompleted,
    attributes: snapshot.attributes,
    completedMaterialIds: snapshot.completedMaterialIds,
    completedCourseIds: snapshot.completedCourseIds,
  };
}

export const useProgressStore = create<ProgressState>()(
  devtools(
    persist(
      (set, get) => ({
        ...EMPTY_SERVER,
        ...EMPTY_LOCAL,
        ownerId: null,
        loading: false,
        hydrated: false,

        hydrate: async (userId) => {
          const { ownerId, loading } = get();
          if (loading) return;

          set({
            loading: true,
            // A different account is signing in on this browser — the persisted
            // local-only state is not theirs.
            ...(ownerId && ownerId !== userId ? EMPTY_LOCAL : {}),
            ownerId: userId,
          });

          const snapshot = await fetchProgress();
          set({
            ...(snapshot ? applySnapshot(snapshot) : {}),
            loading: false,
            hydrated: !!snapshot,
          });
        },

        absorb: (snapshot) => set(applySnapshot(snapshot)),

        clear: () => set({ ...EMPTY_SERVER, ...EMPTY_LOCAL, ownerId: null, hydrated: false }),

        toggleMaterial: async (materialId) => {
          const snapshot = await progressMutate({ op: 'toggleMaterial', materialId });
          if (snapshot) set(applySnapshot(snapshot));
        },

        completeCourse: async (courseId) => {
          if (get().completedCourseIds.includes(courseId)) return;
          const snapshot = await progressMutate({ op: 'completeCourse', courseId });
          if (snapshot) set(applySnapshot(snapshot));
        },

        passAssessment: (assessmentId) =>
          set((s) =>
            s.passedAssessmentIds.includes(assessmentId)
              ? {}
              : { passedAssessmentIds: [...s.passedAssessmentIds, assessmentId] }
          ),

        toggleQuestStep: (questId, stepId) =>
          set((s) => {
            const key = `${questId}:${stepId}`;
            return { questSteps: { ...s.questSteps, [key]: !s.questSteps[key] } };
          }),

        claimQuest: (questId) =>
          set((s) =>
            s.claimedQuestIds.includes(questId)
              ? {}
              : { claimedQuestIds: [...s.claimedQuestIds, questId] }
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
            s.earnedGleamIds.includes(id) ? {} : { earnedGleamIds: [...s.earnedGleamIds, id] }
          ),
      }),
      {
        name: 'north-progress',
        version: 3,
        // Only the local-only half is persisted. Server-owned values are always
        // re-read, so a stale localStorage entry can never show wrong XP.
        partialize: (s) => ({
          ownerId: s.ownerId,
          passedAssessmentIds: s.passedAssessmentIds,
          claimedQuestIds: s.claimedQuestIds,
          questSteps: s.questSteps,
          savedDriftIds: s.savedDriftIds,
          earnedGleamIds: s.earnedGleamIds,
          registeredEventIds: s.registeredEventIds,
        }),
        // v1/v2 persisted a fabricated 2340 XP and a 7-day streak. Discard it.
        migrate: () => ({ ...EMPTY_LOCAL, ownerId: null }),
      }
    ),
    { name: 'progress' }
  )
);
