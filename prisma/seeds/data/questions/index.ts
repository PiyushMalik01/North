import type { SkillQuestionSet } from './types';
import { questions as webPlatform } from './web-platform';
import { questions as htmlCssEssentials } from './html-css-essentials';
import { questions as modernCss } from './modern-css';
import { questions as jsModern } from './js-modern';
import { questions as typescript } from './typescript';
import { questions as gitGithubFlow } from './git-github-flow';
import { questions as toolingVite } from './tooling-vite';
import { questions as tailwindShadcn } from './tailwind-shadcn';
import { questions as react19 } from './react-19';
import { questions as reactPatterns } from './react-patterns';
import { questions as dataFetching } from './data-fetching';
import { questions as nextjsAppRouter } from './nextjs-app-router';
import { questions as cachingRendering } from './caching-rendering';
import { questions as accessibilityPerf } from './accessibility-perf';
import { questions as databasesPostgres } from './databases-postgres';
import { questions as prismaDrizzle } from './prisma-drizzle';
import { questions as apiDesign } from './api-design';
import { questions as authModern } from './auth-modern';
import { questions as aiSdkLlms } from './ai-sdk-llms';
import { questions as ragEmbeddings } from './rag-embeddings';
import { questions as testing } from './testing';
import { questions as observability } from './observability';
import { questions as deployVercel } from './deploy-vercel';
import { questions as webSecurity } from './web-security';
import { questions as capstoneSaas } from './capstone-saas';

export type {
  PracticeQuestionSet,
  SeedChoiceQuestion,
  SeedReasoningQuestion,
  SkillQuestionSet,
} from './types';
export { practiceBank } from './practice';

/** All 25 skill question sets, in curriculum order. */
export const questionBank: SkillQuestionSet[] = [
  webPlatform,
  htmlCssEssentials,
  modernCss,
  jsModern,
  typescript,
  gitGithubFlow,
  toolingVite,
  tailwindShadcn,
  react19,
  reactPatterns,
  dataFetching,
  nextjsAppRouter,
  cachingRendering,
  accessibilityPerf,
  databasesPostgres,
  prismaDrizzle,
  apiDesign,
  authModern,
  aiSdkLlms,
  ragEmbeddings,
  testing,
  observability,
  deployVercel,
  webSecurity,
  capstoneSaas,
];
