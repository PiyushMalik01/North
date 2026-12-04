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
 *    courses) - read from `/api/progress` and never invented. Every write goes
 *    through the API, which decides the XP; the response replaces local state.
 *  - **local-only** (saved drift items) - these
 *    have no backend yet, so they are kept in localStorage and are explicitly
 *    scoped to the account that produced them.
 *
 * Nothing here starts at a flattering number. A new user has zero XP, no
 * streak, and no badges, because that is true.
 */

interface ServerProgress {
  xp: number;
  level: number;
  xpIntoLevel: number;
  rank: string;
  streakDays: number;
  longestStreak: number;
  streakFreezes: number;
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
  longestStreak: 0,
  streakFreezes: 0,
  goal: null,
  onboardingCompleted: false,
  attributes: { ...NEUTRAL_ATTRIBUTES },
  completedMaterialIds: [],
  completedCourseIds: [],
};

interface LocalProgress {
  savedDriftIds: string[];
  /** Events the learner has said they are attending, in flare. */
  registeredEventIds: string[];
}

const EMPTY_LOCAL: LocalProgress = {
  savedDriftIds: [],
  registeredEventIds: [],
};

interface ProgressState extends ServerProgress, LocalProgress {
  /** Which account the persisted local state belongs to. */
  ownerId: string | null;
  loading: boolean;
  hydrated: boolean;
  /** The last load came back empty-handed; cleared when a retry starts. */
  loadFailed: boolean;

  /** Pull the server snapshot for `userId`. Clears local state first if the
   *  persisted data belongs to a different account - otherwise one person's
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
  toggleSavedDrift: (id: string) => void;
  toggleEventRegistration: (id: string) => void;
}

function applySnapshot(snapshot: ProgressResponse): ServerProgress {
  return {
    xp: snapshot.xp,
    level: snapshot.level,
    xpIntoLevel: snapshot.xpIntoLevel,
    rank: snapshot.rank,
    streakDays: snapshot.streakDays,
    longestStreak: snapshot.longestStreak,
    streakFreezes: snapshot.streakFreezes,
    goal: snapshot.goal,
    onboardingCompleted: snapshot.onboardingCompleted,
    attributes: snapshot.attributes,
    completedMaterialIds: snapshot.completedMaterialIds,
    completedCourseIds: snapshot.completedCourseIds,
  };
}

/** Bumped by every hydrate and clear, so a late response can tell it is stale. */
let epoch = 0;

/** Ticks and completions on their way to the server; a second click on one is ignored. */
const inFlight = new Set<string>();

async function once(key: string, run: () => Promise<ProgressResponse | null>): Promise<ProgressResponse | null> {
  if (inFlight.has(key)) return null;
  inFlight.add(key);
  const mine = epoch;
  try {
    const snapshot = await run();
    return mine === epoch ? snapshot : null; // an account switch makes the reply stale
  } finally {
    inFlight.delete(key);
  }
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
        loadFailed: false,

        hydrate: async (userId) => {
          const { ownerId, loading } = get();
          if (loading && ownerId === userId) return;
          // Only another account makes in-flight replies stale; a same-account reload must not.
          if (ownerId !== userId) epoch++;
          const mine = epoch;

          set({
            loading: true,
            loadFailed: false,
            // A different account is signing in on this browser - neither the
            // persisted local-only state nor the old server values are theirs.
            ...(ownerId && ownerId !== userId ? { ...EMPTY_SERVER, ...EMPTY_LOCAL, hydrated: false } : {}),
            ownerId: userId,
          });

          const snapshot = await fetchProgress();
          if (mine !== epoch) return; // another account or a sign-out took over
          set({
            ...(snapshot ? applySnapshot(snapshot) : {}),
            loading: false,
            // A failed refresh keeps the values already shown instead of going back to a placeholder.
            hydrated: !!snapshot || get().hydrated,
            loadFailed: !snapshot && !get().hydrated,
          });
        },

        absorb: (snapshot) => set(applySnapshot(snapshot)),

        clear: () => {
          epoch++;
          set({ ...EMPTY_SERVER, ...EMPTY_LOCAL, ownerId: null, loading: false, hydrated: false, loadFailed: false });
        },

        toggleMaterial: async (materialId) => {
          const snapshot = await once(`m:${materialId}`, () =>
            progressMutate({ op: 'toggleMaterial', materialId })
          );
          if (snapshot) set(applySnapshot(snapshot));
        },

        completeCourse: async (courseId) => {
          if (get().completedCourseIds.includes(courseId)) return;
          const snapshot = await once(`c:${courseId}`, () =>
            progressMutate({ op: 'completeCourse', courseId })
          );
          if (snapshot) set(applySnapshot(snapshot));
        },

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
      }),
      {
        name: 'north-progress',
        version: 5,
        // Only the local-only half is persisted. Server-owned values are always
        // re-read, so a stale localStorage entry can never show wrong XP.
        partialize: (s) => ({
          ownerId: s.ownerId,
          savedDriftIds: s.savedDriftIds,
          registeredEventIds: s.registeredEventIds,
        }),
        // v1/v2 persisted a fabricated 2340 XP and a 7-day streak. Discard it.
        // v3 also kept ticked quest steps, which the server counts now. Drop them.
        migrate: (persisted, version) => {
          if (version < 3) return { ...EMPTY_LOCAL, ownerId: null };
          const rest = { ...(persisted as Record<string, unknown>) };
          delete rest.claimedQuestIds;
          delete rest.questSteps;
          // v4 kept practice quiz passes, which the skill tests replaced.
          delete rest.passedAssessmentIds;
          return rest;
        },
      }
    ),
    { name: 'progress' }
  )
);
