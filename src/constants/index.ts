/**
 * Every route the app actually serves.
 *
 * This list previously contained six paths that had never existed
 * (`/skills/tree`, `/assessments`, `/learning`, `/community`, `/challenges`,
 * `/insights`) and omitted every zone that did. The zone routes themselves are
 * defined once in `components/nest/zones.ts` and are not duplicated here.
 */
export const ROUTES = {
  // public
  HOME: '/',
  BLOG: '/blog',
  INTRO: '/intro',
  LOGIN: '/login',
  SIGNUP: '/signup',

  // signed in
  ONBOARDING: '/onboarding',
  DASHBOARD: '/dashboard',
  SETTINGS: '/settings',
  SKILLS: '/skills',
  DIAGNOSTIC: '/diagnostic',
  PROVE: '/prove',
  PROVE_TEST: '/prove/test',
  CODESPACES: '/codespaces',

  // admin
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_CONTENT: '/admin/content',
  ADMIN_MODERATION: '/admin/moderation',
  ADMIN_REVIEWS: '/admin/reviews',
  ADMIN_SYSTEM: '/admin/system',
  ADMIN_AI: '/admin/ai',
} as const;

export type Route = (typeof ROUTES)[keyof typeof ROUTES];

// Skill Categories
export const SKILL_CATEGORIES = [
  'Web Development',
  'Mobile Development',
  'Data Science',
  'Machine Learning',
  'DevOps',
  'Cloud Computing',
  'Cybersecurity',
  'UI/UX Design',
  'Database',
  'Programming Languages',
] as const;
