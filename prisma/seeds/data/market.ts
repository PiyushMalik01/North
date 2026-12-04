/**
 * Starter careers dataset for the field zone (Section 12).
 *
 * These are broad starter estimates, labelled as such on screen, so a fresh
 * database is not empty. Admins correct and extend them at /admin/market;
 * the seeder only creates rows that do not exist, so their edits survive a
 * re-seed. Pay bands are yearly, for a fresher in India, in lakh rupees.
 */

export const MARKET_SOURCE =
  'North starter estimate from public job postings. Check before relying on it.';
export const MARKET_AS_OF = '2026-12-04';

type Weight = 1 | 2 | 3;

export interface SeedRole {
  slug: string;
  title: string;
  summary: string;
  demand: number;
  trend: 'UP' | 'FLAT' | 'DOWN';
  salary: [number, number];
  /** Skill node slug to weight: 3 core, 2 useful, 1 a plus. */
  skills: Record<string, Weight>;
}

export const roles: SeedRole[] = [
  {
    slug: 'full-stack-engineer',
    title: 'Full-stack engineer',
    summary:
      'Builds a product end to end: the screens, the API behind them and the database under that.',
    demand: 90,
    trend: 'UP',
    salary: [5, 16],
    skills: {
      'js-modern': 3,
      typescript: 3,
      'react-19': 3,
      'nextjs-app-router': 3,
      'databases-postgres': 3,
      'api-design': 3,
      'prisma-drizzle': 2,
      'auth-modern': 2,
      'deploy-vercel': 2,
      'git-github-flow': 2,
      testing: 2,
      'web-security': 1,
    },
  },
  {
    slug: 'frontend-engineer',
    title: 'Frontend engineer',
    summary:
      'Turns designs into fast, accessible interfaces and owns how the product feels in the browser.',
    demand: 85,
    trend: 'UP',
    salary: [4, 14],
    skills: {
      'html-css-essentials': 3,
      'js-modern': 3,
      typescript: 3,
      'react-19': 3,
      'web-platform': 2,
      'modern-css': 2,
      'react-patterns': 2,
      'nextjs-app-router': 2,
      'accessibility-perf': 2,
      'git-github-flow': 2,
      'tailwind-shadcn': 1,
      testing: 1,
    },
  },
  {
    slug: 'backend-engineer',
    title: 'Backend engineer',
    summary:
      'Designs the APIs, data and services a product runs on, and keeps them correct under load.',
    demand: 80,
    trend: 'FLAT',
    salary: [5, 15],
    skills: {
      typescript: 3,
      'databases-postgres': 3,
      'api-design': 3,
      'auth-modern': 3,
      'js-modern': 2,
      'prisma-drizzle': 2,
      'web-security': 2,
      observability: 2,
      testing: 2,
      'deploy-vercel': 2,
      'git-github-flow': 2,
    },
  },
  {
    slug: 'ai-application-engineer',
    title: 'AI application engineer',
    summary:
      'Builds features on top of language models: prompts, retrieval, tools and the evaluation around them.',
    demand: 75,
    trend: 'UP',
    salary: [6, 20],
    skills: {
      typescript: 3,
      'ai-sdk-llms': 3,
      'rag-embeddings': 3,
      'api-design': 2,
      'nextjs-app-router': 2,
      'databases-postgres': 2,
      'web-security': 1,
      'deploy-vercel': 1,
    },
  },
  {
    slug: 'devops-platform-engineer',
    title: 'DevOps and platform engineer',
    summary:
      'Owns how code ships and runs: pipelines, environments, monitoring and incident response.',
    demand: 60,
    trend: 'FLAT',
    salary: [5, 14],
    skills: {
      'deploy-vercel': 3,
      observability: 3,
      'git-github-flow': 3,
      'web-security': 2,
      testing: 2,
      'databases-postgres': 1,
      'tooling-vite': 1,
    },
  },
  {
    slug: 'qa-automation-engineer',
    title: 'QA automation engineer',
    summary:
      'Writes the tests that catch a broken release before users do, from unit tests to browser runs.',
    demand: 55,
    trend: 'FLAT',
    salary: [3, 9],
    skills: {
      testing: 3,
      'js-modern': 3,
      typescript: 2,
      'git-github-flow': 2,
      'web-platform': 2,
      'accessibility-perf': 2,
    },
  },
  {
    slug: 'ui-engineer',
    title: 'UI engineer (design systems)',
    summary: 'Builds the shared components and styles every other screen is made from.',
    demand: 50,
    trend: 'FLAT',
    salary: [4, 12],
    skills: {
      'html-css-essentials': 3,
      'modern-css': 3,
      'tailwind-shadcn': 3,
      'react-19': 3,
      'accessibility-perf': 3,
      'react-patterns': 2,
    },
  },
];

export interface SeedFirm {
  slug: string;
  name: string;
  blurb: string;
  sector: string;
  url: string;
  roles: string[];
}

export const firms: SeedFirm[] = [
  {
    slug: 'razorpay',
    name: 'Razorpay',
    blurb: 'Payments and business banking for companies in India.',
    sector: 'Fintech',
    url: 'https://razorpay.com',
    roles: [
      'full-stack-engineer',
      'backend-engineer',
      'frontend-engineer',
      'devops-platform-engineer',
    ],
  },
  {
    slug: 'zerodha',
    name: 'Zerodha',
    blurb: 'A large Indian stock broker, known for a small in-house technology team.',
    sector: 'Fintech',
    url: 'https://zerodha.com',
    roles: ['backend-engineer', 'full-stack-engineer', 'frontend-engineer'],
  },
  {
    slug: 'postman',
    name: 'Postman',
    blurb: 'A platform for designing, testing and documenting APIs.',
    sector: 'Developer tools',
    url: 'https://www.postman.com',
    roles: ['frontend-engineer', 'backend-engineer', 'qa-automation-engineer', 'ui-engineer'],
  },
  {
    slug: 'browserstack',
    name: 'BrowserStack',
    blurb: 'Cloud testing for websites and mobile apps on real browsers and devices.',
    sector: 'Developer tools',
    url: 'https://www.browserstack.com',
    roles: ['qa-automation-engineer', 'devops-platform-engineer', 'full-stack-engineer'],
  },
  {
    slug: 'freshworks',
    name: 'Freshworks',
    blurb: 'Customer support and IT service software sold as a service.',
    sector: 'SaaS',
    url: 'https://www.freshworks.com',
    roles: ['full-stack-engineer', 'frontend-engineer', 'ai-application-engineer', 'ui-engineer'],
  },
  {
    slug: 'zoho',
    name: 'Zoho',
    blurb: 'A suite of business software, built largely in-house in India.',
    sector: 'SaaS',
    url: 'https://www.zoho.com',
    roles: [
      'full-stack-engineer',
      'backend-engineer',
      'qa-automation-engineer',
      'ai-application-engineer',
    ],
  },
];
