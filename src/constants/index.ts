/**
 * Every route the app actually serves.
 *
 * This list previously contained six paths that had never existed
 * (`/skills/tree`, `/assessments`, `/learning`, `/community`, `/challenges`,
 * `/insights`) and omitted every zone that did. The zone routes themselves are
 * defined once in `constants/zones.ts` and are not duplicated here.
 */
export const ROUTES = {
  // public
  HOME: '/',
  BLOG: '/blog',
  INTRO: '/intro',
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // signed in
  ONBOARDING: '/onboarding',
  DASHBOARD: '/dashboard',
  SETTINGS: '/settings',
  SKILLS: '/skills',
  SKILL_LESSON: '/skills/[slug]/lessons/[key]',
  PROVE: '/prove',
  PROVE_TEST: '/prove/test',
  PROVE_CODE: '/prove/code',
  SPARK: '/spark',
  SPARK_STACK: '/spark/stack',
  SPARK_ARCADE: '/spark/arcade',
  SPARK_DAILY: '/spark/daily',
  SKILL_MAP: '/trace/map',
  HUDDLE_COLLEGE: '/huddle/college',
  HUDDLE_DOUBTS: '/huddle/doubts',
  FLARE: '/flare',
  FLARE_CHALLENGES: '/flare/challenges',

  // admin
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_CONTENT: '/admin/content',
  ADMIN_MODERATION: '/admin/moderation',
  ADMIN_REVIEWS: '/admin/reviews',
  ADMIN_SIMILARITY: '/admin/similarity',
  ADMIN_COLLEGES: '/admin/colleges',
  ADMIN_TEACHERS: '/admin/teachers',
  ADMIN_LESSONS: '/admin/lessons',
  ADMIN_SYSTEM: '/admin/system',
  ADMIN_AI: '/admin/ai',
  SPARK_BUG: '/spark/bug',
  SPARK_RELIGHT: '/spark/relight',
  SPARK_RANKED: '/spark/ranked',
  ADMIN_ANNOUNCEMENTS: '/admin/announcements',
  CHART_TIMETABLE: '/chart/timetable',
  CHART_PLANNER: '/chart/planner',
  ADMIN_MARKET: '/admin/market',
  RESUME: '/resume',
  RECRUIT: '/recruit',
  PING_NEWSLETTER: '/ping/newsletter',
  ADMIN_NEWSLETTER: '/admin/newsletter',
  CHART: '/chart',
  CHART_PYQS: '/chart/pyqs',
  CHART_PYQ_ATTEMPT: '/chart/pyqs/attempt',
  CHART_MOCK: '/chart/mock',
  CHART_MOCK_ATTEMPT: '/chart/mock/attempt',
  CHART_SPRINT_MISSES: '/chart/mock/sprint',
  ADMIN_PAPERS: '/admin/papers',
  ADMIN_PAPER_DRAFTS: '/admin/papers/drafts',
  HUDDLE_COLLEGE_CONTENT: '/huddle/college/content',
  HUDDLE_COLLEGE_ANALYTICS: '/huddle/college/analytics',
  HUDDLE_COLLEGE_LIBRARY: '/huddle/college/library',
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
