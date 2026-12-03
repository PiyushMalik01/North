import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
  Provider,
  SkillTag,
  Topic,
  Course,
  CourseModule,
  Material,
  Roadmap,
} from '@/data/platform/content';
import { fetchContent, contentMutate } from '@/lib/platform/sync';

/**
 * The content library, mirrored from the database.
 *
 * Every mutation is server-first: the API call is awaited and local state is
 * only updated once the write succeeded. The previous version applied the edit
 * optimistically, generated the primary key on the client, and never rolled
 * back on failure - so the CMS could show content the database did not have.
 */

let hydrating: Promise<void> | null = null;

interface ContentState {
  /** Catalog reference data. Authored by the catalog seeder, not the CMS, so
   *  these are read-only here: the store mirrors them but never writes them. */
  providers: Provider[];
  skills: SkillTag[];
  modules: CourseModule[];

  topics: Topic[];
  courses: Course[];
  materials: Material[];
  roadmaps: Roadmap[];
  hydrated: boolean;
  /** True when the last fetch failed, so the UI can say so instead of
   *  rendering an empty catalogue as if it were the real one. */
  loadFailed: boolean;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;

  addTopic: (data: Omit<Topic, 'id'>) => Promise<string | null>;
  updateTopic: (id: string, patch: Partial<Omit<Topic, 'id'>>) => Promise<boolean>;
  deleteTopic: (id: string) => Promise<boolean>;

  addCourse: (data: Omit<Course, 'id'>) => Promise<string | null>;
  updateCourse: (id: string, patch: Partial<Omit<Course, 'id'>>) => Promise<boolean>;
  deleteCourse: (id: string) => Promise<boolean>;

  addMaterial: (data: Omit<Material, 'id'>) => Promise<string | null>;
  updateMaterial: (id: string, patch: Partial<Omit<Material, 'id'>>) => Promise<boolean>;
  deleteMaterial: (id: string) => Promise<boolean>;

  addRoadmap: (data: Omit<Roadmap, 'id'>) => Promise<string | null>;
  updateRoadmap: (id: string, patch: Partial<Omit<Roadmap, 'id'>>) => Promise<boolean>;
  deleteRoadmap: (id: string) => Promise<boolean>;
}

export const useContentStore = create<ContentState>()(
  devtools(
    (set, get) => {
      /** Pull the whole catalogue back from the server. Used after every write
       *  so cascades (deleting a topic removes its courses) stay accurate
       *  without the client re-implementing them. */
      async function refresh(): Promise<void> {
        const content = await fetchContent();
        if (!content) {
          set({ loadFailed: true });
          return;
        }
        set({
          providers: content.providers,
          skills: content.skills,
          modules: content.modules,
          topics: content.topics,
          courses: content.courses,
          materials: content.materials,
          roadmaps: content.roadmaps,
          hydrated: true,
          loadFailed: false,
        });
      }

      async function write(
        entity: 'topic' | 'course' | 'material' | 'roadmap',
        op: 'create' | 'update' | 'delete',
        id?: string,
        data?: Parameters<typeof contentMutate>[3]
      ): Promise<string | null> {
        const result = await contentMutate(entity, op, id, data);
        if (!result.ok) return null;
        await refresh();
        return result.id ?? id ?? null;
      }

      return {
        // Empty until the server answers. Seeding this with static content made
        // an unsaved catalogue look real before hydration.
        providers: [],
        skills: [],
        modules: [],
        topics: [],
        courses: [],
        materials: [],
        roadmaps: [],
        hydrated: false,
        loadFailed: false,

        hydrate: async () => {
          if (get().hydrated) return;
          // Concurrent callers share the in-flight request instead of racing.
          hydrating ??= refresh().finally(() => {
            hydrating = null;
          });
          await hydrating;
        },

        refresh,

        addTopic: (data) => write('topic', 'create', undefined, data),
        updateTopic: async (id, patch) => (await write('topic', 'update', id, patch)) !== null,
        deleteTopic: async (id) => (await write('topic', 'delete', id)) !== null,

        addCourse: (data) => write('course', 'create', undefined, data),
        updateCourse: async (id, patch) => (await write('course', 'update', id, patch)) !== null,
        deleteCourse: async (id) => (await write('course', 'delete', id)) !== null,

        addMaterial: (data) => write('material', 'create', undefined, data),
        updateMaterial: async (id, patch) =>
          (await write('material', 'update', id, patch)) !== null,
        deleteMaterial: async (id) => (await write('material', 'delete', id)) !== null,

        addRoadmap: (data) => write('roadmap', 'create', undefined, data),
        updateRoadmap: async (id, patch) => (await write('roadmap', 'update', id, patch)) !== null,
        deleteRoadmap: async (id) => (await write('roadmap', 'delete', id)) !== null,
      };
    },
    { name: 'content' }
  )
);
