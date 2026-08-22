// App Configuration
export const APP_NAME = 'North';
export const APP_DESCRIPTION = 'AI-Driven Skill Intelligence & Learning Platform';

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
  CODESPACES: '/codespaces',

  // admin
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_CONTENT: '/admin/content',
  ADMIN_MODERATION: '/admin/moderation',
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

export const SKILL_DESCRIPTIONS: Record<string, string> = {
  'Web Development': 'build websites & apps people actually use',
  'Mobile Development': 'create apps for phones — iOS, Android, or both',
  'Data Science': 'find stories hidden in numbers and data',
  'Machine Learning': 'teach computers to learn and spot patterns',
  'DevOps': 'automate builds, deploys & keep systems alive',
  'Cloud Computing': 'run apps at scale on AWS, Azure, or GCP',
  'Cybersecurity': 'protect systems from hackers and threats',
  'UI/UX Design': 'design interfaces that look great and feel right',
  'Database': 'organize, store & query data efficiently',
  'Programming Languages': 'master Python, Java, C++ and more',
};

// Assessment Types
export const ASSESSMENT_TYPES = {
  CODING: 'coding',
  REASONING: 'reasoning',
  QUIZ: 'quiz',
} as const;

// Difficulty Levels
export const DIFFICULTY_LEVELS = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
} as const;

// User Roles
export const USER_ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin',
  RECRUITER: 'recruiter',
} as const;

// Learning Time Frames
export const LEARNING_TIMEFRAMES = {
  ONE_MONTH: '1month',
  THREE_MONTHS: '3months',
  SIX_MONTHS: '6months',
} as const;

// Gamification Constants
export const ATTRIBUTE_TYPES = {
  DEPTH: 'depth',
  EXECUTION: 'execution',
  CONSISTENCY: 'consistency',
  COLLABORATION: 'collaboration',
  CLARITY: 'clarity',
} as const;

export const QUEST_TYPES = {
  SKILL: 'skill',
  RECALL: 'recall',
  CHALLENGE: 'challenge',
} as const;

// Status Constants
export const SKILL_STATUS = {
  LOCKED: 'locked',
  UNLOCKED: 'unlocked',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  REINFORCED: 'reinforced',
} as const;

// Pagination
export const DEFAULT_PAGE_SIZE = 20;

// Toast Messages
export const TOAST_MESSAGES = {
  SUCCESS: {
    SKILL_COMPLETED: 'Congratulations! Skill completed successfully!',
    ASSESSMENT_PASSED: 'Great job! Assessment passed!',
    PROFILE_UPDATED: 'Profile updated successfully',
  },
  ERROR: {
    GENERIC: 'Something went wrong. Please try again.',
    NETWORK: 'Network error. Please check your connection.',
    AUTH_FAILED: 'Authentication failed. Please login again.',
  },
} as const;
