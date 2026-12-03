import type { PracticeQuestionSet } from '../types';
import { practice as webPlatform } from './web-platform';
import { practice as htmlCssEssentials } from './html-css-essentials';
import { practice as modernCss } from './modern-css';
import { practice as jsModern } from './js-modern';
import { practice as typescript } from './typescript';
import { practice as gitGithubFlow } from './git-github-flow';
import { practice as toolingVite } from './tooling-vite';
import { practice as tailwindShadcn } from './tailwind-shadcn';
import { practice as react19 } from './react-19';
import { practice as reactPatterns } from './react-patterns';
import { practice as dataFetching } from './data-fetching';
import { practice as nextjsAppRouter } from './nextjs-app-router';
import { practice as cachingRendering } from './caching-rendering';
import { practice as accessibilityPerf } from './accessibility-perf';
import { practice as databasesPostgres } from './databases-postgres';
import { practice as prismaDrizzle } from './prisma-drizzle';
import { practice as apiDesign } from './api-design';
import { practice as authModern } from './auth-modern';
import { practice as aiSdkLlms } from './ai-sdk-llms';
import { practice as ragEmbeddings } from './rag-embeddings';
import { practice as testing } from './testing';
import { practice as observability } from './observability';
import { practice as deployVercel } from './deploy-vercel';
import { practice as webSecurity } from './web-security';
import { practice as capstoneSaas } from './capstone-saas';

/** One practice set per skill, in curriculum order. */
export const practiceBank: PracticeQuestionSet[] = [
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
