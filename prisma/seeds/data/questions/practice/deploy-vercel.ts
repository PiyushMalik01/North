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
      prompt: 'A bad release breaks production. What is the fastest safe way to recover on Vercel?',
      options: [
        'Promote the previous good deployment back to production',
        'Delete the whole project and create it again from scratch',
        'Wait for the users to clear their browser cache by hand',
        'Edit the files on the live server by hand',
      ],
      answer: 0,
      explanation:
        'Previous deployments are kept, so you can point production back to a working one at once.',
    },
    {
      key: 'deploy-vercel:p03',
      kind: 'QUIZ',
      prompt:
        'You change `NEXT_PUBLIC_API_URL` in Vercel. Why must you build again before the browser sees the new value?',
      options: [
        'Browsers refresh environment variables only each week',
        'Public variables are read from a database at each request',
        'Vercel hides changes until you clear the CDN by hand',
        'Its value is inlined into the JavaScript at build time',
      ],
      answer: 3,
      explanation:
        'NEXT_PUBLIC_ values are written into the bundle during the build, so a new build is needed.',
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
      prompt: 'What creates a preview deployment on Vercel?',
      options: [
        'A manual upload of your files only',
        'Only a merge into the main branch',
        'A scheduled nightly job at midnight',
        'Each push to a pull request branch',
      ],
      answer: 3,
      explanation: 'The Git integration builds every pushed branch and gives it a preview URL.',
    },
  ],
};
