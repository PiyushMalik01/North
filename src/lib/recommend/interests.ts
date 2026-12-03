/**
 * Which skills a profile interest points at. Interests are the domain names
 * onboarding stores (SKILL_CATEGORIES). A node matches a domain when it sits in
 * one of its branches, or when a keyword appears in its name, slug or
 * description. Data, so a new domain is one more row.
 */
export interface InterestRule {
  /** Short label used in the reason ("Matches your interest in web"). */
  label: string;
  /** Branch slugs, as seeded. */
  branches: string[];
  /** Lower-case word beginnings matched against name, slug and description. */
  words: string[];
}

export const INTEREST_MAP: Record<string, InterestRule> = {
  'Web Development': {
    label: 'web',
    branches: ['core', 'frontend-stack', 'production-frontend'],
    words: ['html', 'css', 'react', 'next'],
  },
  'Mobile Development': { label: 'mobile', branches: [], words: ['mobile', 'responsive', 'pwa'] },
  'Data Science': { label: 'data', branches: [], words: ['data', 'sql', 'postgres', 'analytics'] },
  'Machine Learning': { label: 'ai', branches: ['ai-layer'], words: ['llm', 'embedding', 'machine learning'] },
  DevOps: { label: 'infra', branches: ['ship-it'], words: ['deploy', 'ci/cd', 'continuous integration', 'observability'] },
  'Cloud Computing': { label: 'cloud', branches: [], words: ['deploy', 'vercel', 'edge', 'cloud'] },
  Cybersecurity: { label: 'security', branches: [], words: ['security', 'auth'] },
  'UI/UX Design': { label: 'design', branches: [], words: ['css', 'tailwind', 'accessib', 'design'] },
  Database: { label: 'data', branches: [], words: ['database', 'postgres', 'prisma', 'sql'] },
  'Programming Languages': { label: 'languages', branches: [], words: ['typescript', 'javascript', 'js-'] },
};
