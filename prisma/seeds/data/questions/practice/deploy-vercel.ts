import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'deploy-vercel',
  choice: [
    {
      key: 'deploy-vercel:p01',
      kind: 'QUIZ',
      prompt:
        'You changed an environment variable in the Vercel dashboard, but the live site still shows the old value. Why?',
      options: [
        'The browser cache holds the old variable',
        'Variables are refreshed only once each day at midnight',
        'The change only applies to new deployments, so redeploy',
        'Production reads the variables straight from the GitHub repo',
      ],
      answer: 2,
      explanation:
        'Environment variables are fixed into a deployment, so a new deployment is needed to use the change.',
    },
    {
      key: 'deploy-vercel:p02',
      kind: 'QUIZ',
      prompt:
        'A build works on your Windows laptop but fails on Vercel with "Module not found" for `./Button`, while the file is named `button.tsx`. What is the likely cause?',
      options: [
        'Letter case differs, and the Linux build is case sensitive',
        'Vercel does not support `.tsx` files in the components folder',
        'Windows keeps a cache that Vercel deletes during deploy',
        'The name `Button` is reserved by the build platform',
      ],
      answer: 0,
      explanation:
        'Windows ignores letter case in file names, but the Linux build machine treats Button and button as different files.',
    },
    {
      key: 'deploy-vercel:p03',
      kind: 'QUIZ',
      prompt:
        'A route that takes 20 minutes works locally but fails on Vercel with a timeout. What is the best fix?',
      options: [
        'Add more `console.log` lines so that it runs faster',
        'Rename the route file to use a `.js` extension',
        'Ask users to clear their browser cache first',
        'Run the long work in a background job and return quickly',
      ],
      answer: 3,
      explanation:
        'Serverless functions have a maximum run time, so slow work belongs in a background job.',
    },
    {
      key: 'deploy-vercel:p04',
      kind: 'RAPID_FIRE',
      prompt: 'In which folder do GitHub Actions workflow files live?',
      options: ['`.actions/`', '`.github/workflows/`', '`.ci/`', '`workflows/` at the repo root'],
      answer: 1,
      explanation: 'GitHub reads workflow YAML files from .github/workflows.',
    },
    {
      key: 'deploy-vercel:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which DNS record type points a bare domain like `example.com` to an IP address?',
      options: ['`CNAME`', '`MX`', '`A`', '`TXT`'],
      answer: 2,
      explanation: 'An A record maps a name to an IPv4 address.',
    },
    {
      key: 'deploy-vercel:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which file tells the Vercel CLI which files not to upload?',
      options: ['`.deployignore`', '`.buildignore`', '`.uploadskip`', '`.vercelignore`'],
      answer: 3,
      explanation: 'A .vercelignore file lists paths that the CLI leaves out of a deployment.',
    },
  ],
};
