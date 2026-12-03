/** Shapes for the careers dataset as the API returns it. Safe for client code. */

export type Trend = 'UP' | 'FLAT' | 'DOWN';
export type SkillStateName = 'locked' | 'open' | 'in-progress' | 'done';

export interface RoleSkillView {
  nodeId: string;
  slug: string;
  name: string;
  /** 3 core, 2 useful, 1 a plus. */
  weight: number;
  state: SkillStateName;
}

export interface RoleView {
  id: string;
  slug: string;
  title: string;
  summary: string;
  demand: number;
  trend: Trend;
  salaryMinLpa: number | null;
  salaryMaxLpa: number | null;
  source: string;
  sourceUrl: string | null;
  asOf: string;
  skills: RoleSkillView[];
  /** Weighted share of the role's skills the learner has proven, 0 to 100. */
  match: number;
  firms: { slug: string; name: string }[];
}

export interface SkillDemandView {
  nodeId: string;
  slug: string;
  name: string;
  /** Relative demand across the curated roles, 0 to 100 (the top skill is 100). */
  demand: number;
  coreIn: number;
  roles: { slug: string; title: string; weight: number }[];
  state: SkillStateName;
}

export interface FirmView {
  id: string;
  slug: string;
  name: string;
  blurb: string;
  sector: string;
  url: string | null;
  stack: string[];
  roles: { slug: string; title: string; match: number }[];
}

export interface CareersPayload {
  roles: RoleView[];
  skills: SkillDemandView[];
  firms: FirmView[];
  /** The most recent day any figure was checked, or null with no data. */
  asOf: string | null;
}
