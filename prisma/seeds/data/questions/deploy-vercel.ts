import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'deploy-vercel',
  choice: [
    {
      key: 'deploy-vercel:q01',
      kind: 'QUIZ',
      prompt:
        'A PR preview works, but production shows `undefined` for your API base URL. You set the variable in Vercel last week. What is the most likely cause?',
      options: [
        'Vercel strips environment variables from production by default',
        'The variable name must be written in lowercase to apply',
        'Production builds cannot read any environment variables',
        'The variable was only enabled for the Preview environment',
      ],
      answer: 3,
      explanation:
        'Vercel scopes each variable to Production, Preview and Development, so one missing scope gives undefined there.',
    },
    {
      key: 'deploy-vercel:q02',
      kind: 'QUIZ',
      prompt: 'Which of these environment variables can be read in browser code in a Next.js app?',
      options: [
        '`DATABASE_POOL_URL`',
        '`STRIPE_WEBHOOK_SECRET`',
        '`NEXT_PUBLIC_API_URL`',
        '`SESSION_COOKIE_SECRET`',
      ],
      answer: 2,
      explanation:
        'Only variables prefixed with `NEXT_PUBLIC_` are inlined into client bundles, which is why secrets must not use that prefix.',
    },
    {
      key: 'deploy-vercel:q03',
      kind: 'QUIZ',
      prompt:
        'A Vercel cron job calls `/api/cleanup` nightly, but the route is public. How do you stop strangers from triggering it?',
      options: [
        'Check the `Authorization` header against `CRON_SECRET`',
        'Hide the route behind a long path like `/api/x7k2-cleanup`',
        'Rely on the schedule so calls at other times are ignored',
        'Match the `User-Agent` header to the cron caller',
      ],
      answer: 0,
      explanation:
        'Vercel sends the configured secret in the header, so the handler can reject any request that lacks it.',
    },
    {
      key: 'deploy-vercel:q04',
      kind: 'QUIZ',
      prompt:
        'You have two features: a geo-based redirect on every request, and PDF generation using a native Node library. Which runtime choice is sensible?',
      options: [
        'Edge for both, since edge is always faster',
        'Edge for the redirect and the Node runtime for the PDF',
        'The Node runtime for the redirect and Edge for the PDF',
        'Neither, because redirects need a separate server',
      ],
      answer: 1,
      explanation:
        'Edge suits small low-latency request logic, while native Node libraries need the full Node runtime.',
    },
    {
      key: 'deploy-vercel:q05',
      kind: 'QUIZ',
      prompt:
        'Your GitHub Actions workflow runs `npm install` and sometimes resolves different versions than your laptop. What is the best change?',
      options: [
        'Pin Node to `latest` so each run uses the newest version',
        'Delete `package-lock.json` so versions resolve fresh',
        'Run `npm install` twice to settle on a stable result',
        'Use `npm ci` with dependency caching in the workflow',
      ],
      answer: 3,
      explanation:
        '`npm ci` installs exactly what the lockfile says, and caching keeps the step fast.',
    },
    {
      key: 'deploy-vercel:q06',
      kind: 'QUIZ',
      prompt:
        'You want a PR to be unmergeable unless Vitest, Playwright and Lighthouse checks pass. Where do you enforce that?',
      options: [
        'Branch protection rules that require those checks',
        'A reminder in the README asking authors to run them',
        'A Slack message sent to the channel when a check fails',
        'A Vercel project setting that hides the Merge button',
      ],
      answer: 0,
      explanation:
        'Required status checks in branch protection are what actually block merging until the checks succeed.',
    },
    {
      key: 'deploy-vercel:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Each pull request branch gets its own unique URL. What is this called?',
      options: [
        'A scheduled cron job',
        'A custom domain alias',
        'A preview deployment',
        'A serverless edge function',
      ],
      answer: 2,
      explanation:
        'Preview deployments build every branch so you can review changes before merging.',
    },
    {
      key: 'deploy-vercel:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Where should a secret API key for your app be stored?',
      options: [
        'In a config file committed to the repo',
        'In the project environment variables',
        'In a comment inside the client bundle',
        'In a public gist linked from the README',
      ],
      answer: 1,
      explanation:
        'Environment variables keep secrets out of source control and scoped per environment.',
    },
    {
      key: 'deploy-vercel:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which file defines cron schedules on Vercel?',
      options: ['package.json', 'next.config.js', '.env', 'vercel.json'],
      answer: 3,
      explanation: 'Cron schedules are declared in the `crons` array of `vercel.json`.',
    },
    {
      key: 'deploy-vercel:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'With the default Git integration, what does merging to the production branch trigger?',
      options: [
        'A production deployment',
        'Only a preview deployment',
        'A database migration',
        'A DNS change',
      ],
      answer: 0,
      explanation:
        'Pushes to the production branch are built and promoted to production automatically.',
    },
    {
      key: 'deploy-vercel:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which DNS record type points `www.example.com` at another hostname?',
      options: ['AAAA', 'CNAME', 'TXT', 'DNSKEY'],
      answer: 1,
      explanation: 'A CNAME record makes one hostname an alias for another hostname.',
    },
    {
      key: 'deploy-vercel:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which command installs the exact versions in the lockfile for CI?',
      options: ['npm update', 'npm start', 'npm ci', 'npm init'],
      answer: 2,
      explanation:
        '`npm ci` does a clean install from the lockfile and fails if it is out of sync.',
    },
  ],
  reasoning: [
    {
      key: 'deploy-vercel:r01',
      prompt:
        'A change passed on your laptop, was merged, and broke production because an environment variable was missing there. Explain how that happened, and describe the pipeline and settings you would put in place so the same mistake is caught before users see it.',
      rubric: [
        'Explains that env vars are scoped per environment, so local and Preview values can differ from Production.',
        'Describes PR previews that build with the same config as production so the failure appears early.',
        'Describes required CI checks (tests, lint, build) with branch protection before merge.',
        'Suggests a safeguard such as validating required env vars at build or start-up so a missing value fails loudly.',
        'Mentions a way to roll back quickly, such as promoting a previous deployment.',
      ],
    },
    {
      key: 'deploy-vercel:r02',
      prompt:
        'Your app needs a country-based redirect on every request and also a route that generates reports using a heavy Node library and a database. Decide where each should run (Edge or the Node runtime) and justify your choices, including one trade-off you accept.',
      rubric: [
        'Puts the redirect on Edge because it is small, runs before the page, and benefits from low latency near the user.',
        'Puts the report route on the Node runtime because it needs Node APIs, native libraries or long-running work.',
        'Names Edge limits such as restricted Node APIs, smaller bundle limits or database connection constraints.',
        'States a real trade-off, such as distance to the database or cold start versus capability.',
      ],
    },
  ],
};
