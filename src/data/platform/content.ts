/**
 * The platform's content model - the single source of truth for learning material.
 * Admins create/edit these via the CMS; learners consume them in trace + course
 * pages. Shapes live here, the payload lives in ./catalog, and the database
 * (seeded from that payload) wins once the store hydrates.
 *
 *   Provider ──< Course ──< Module
 *                  │  └──< Material
 *                  ├──< skillIds ──> SkillTag
 *                  └──< prereqIds ─> Course
 *   Topic ──< Course
 *   Roadmap ──< (ordered course refs)
 */

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type MaterialType = 'video' | 'article' | 'doc' | 'link' | 'exercise';

export interface Topic {
  id: string;
  name: string;
  slug: string;
  blurb: string;
}

/** The institution a course comes from (Harvard, Hugging Face, AWS, …). */
export interface Provider {
  id: string;
  slug: string;
  name: string;
  websiteUrl: string;
  logoUrl?: string;
}

/** A tech skill a course teaches, grouped by category for filtering. */
export interface SkillTag {
  id: string;
  name: string;
  category: string;
}

/** One chapter of a course's curriculum - what the accordion renders. */
export interface CourseModule {
  id: string;
  courseId: string;
  moduleNumber: number;
  title: string;
  description: string;
  estimatedHours: number;
  /** Official page for this module, when the provider publishes one. */
  url?: string;
}

export interface Material {
  id: string;
  courseId: string;
  type: MaterialType;
  title: string;
  /**
   * Where the material lives, or null for an `exercise`, which is completed
   * in-app. Never a placeholder: if there is nothing to open, there is no URL,
   * and the UI renders the row without a link rather than a dead one.
   */
  url: string | null;
  minutes: number;
}

export interface Course {
  id: string;
  topicId: string;
  title: string;
  level: CourseLevel;
  summary: string;
  tags: string[];
  xp: number; // granted when the whole course is completed
  proveId?: string; // optional assessment that caps the course (see prove.ts)

  // Catalog metadata - present on externally-sourced courses, optional for
  // courses authored in the admin CMS.
  /** Stable public identifier, e.g. "CS50X". */
  code?: string;
  providerId?: string;
  workloadHours?: number;
  isFree?: boolean;
  certAvailable?: boolean;
  thumbnailUrl?: string;
  /** Canonical page on the provider's own site. */
  externalUrl?: string;
  skillIds?: string[];
  prereqIds?: string[];
}

export interface RoadmapStep {
  courseId: string;
  note?: string;
}

export interface Roadmap {
  id: string;
  title: string;
  blurb: string;
  topicId?: string;
  steps: RoadmapStep[];
}

export interface ContentSeed {
  providers: Provider[];
  topics: Topic[];
  skills: SkillTag[];
  courses: Course[];
  modules: CourseModule[];
  materials: Material[];
  roadmaps: Roadmap[];
}

// ─── seed ────────────────────────────────────────────────────────────────────

export {
  seedProviders,
  seedTopics,
  seedSkills,
  seedCourses,
  seedModules,
  seedMaterials,
  seedRoadmaps,
} from './catalog';

import {
  seedProviders,
  seedTopics,
  seedSkills,
  seedCourses,
  seedModules,
  seedMaterials,
  seedRoadmaps,
} from './catalog';

export const contentSeed: ContentSeed = {
  providers: seedProviders,
  topics: seedTopics,
  skills: seedSkills,
  courses: seedCourses,
  modules: seedModules,
  materials: seedMaterials,
  roadmaps: seedRoadmaps,
};
