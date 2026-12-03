import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'observability',
  choice: [
    {
      key: 'observability:q01',
      kind: 'QUIZ',
      prompt:
        'Your API logs `console.error("payment failed " + err)` as free text. During an incident you need every log line for one failing request. What is the best change?',
      options: [
        'Log more text per line so grep has more words to match against',
        'Write logs to `/tmp/app.log` on each serverless instance',
        'Log JSON with fields such as `requestId`, `route` and `userId`',
        'Turn the log level down so fewer lines are produced',
      ],
      answer: 2,
      explanation:
        'Structured fields let you filter and group logs by request, route or user instead of guessing at text.',
    },
    {
      key: 'observability:q02',
      kind: 'QUIZ',
      prompt:
        'Sentry shows a production error with the frame `at t (page-4f2a.js:1:48213)`. What should you set up so the stack shows your original file and line?',
      options: [
        'Upload source maps for each release during the build',
        'Disable minification permanently in production builds',
        'Ask users to reproduce the bug in a development build',
        'Log the minified file name in a custom tag',
      ],
      answer: 0,
      explanation:
        'Source maps let the tracker translate minified positions back to the original source files.',
    },
    {
      key: 'observability:q03',
      kind: 'QUIZ',
      prompt:
        'A user says `/api/checkout` returned a 500 error around 14:03 today. What is the best first step in Vercel runtime logs?',
      options: [
        'Redeploy the last version and see if the error goes away',
        'Read all logs from the past week from the top',
        'Add a new log line and wait for it to happen again',
        'Filter by that path, status 500 and the time window',
      ],
      answer: 3,
      explanation:
        'Narrowing by route, status and time quickly isolates the failing request and its request ID.',
    },
    {
      key: 'observability:q04',
      kind: 'QUIZ',
      prompt:
        'Your on-call alert pages you for every single 404 caused by bots probing random URLs. Which change makes the alert more useful?',
      options: [
        'Disable alerts entirely and check the dashboard every morning instead',
        'Alert when the 5xx rate crosses a threshold over a time window',
        'Send every alert to a shared channel nobody is paged by',
        'Alert on every error event but with a louder notification',
      ],
      answer: 1,
      explanation:
        'Alerting on a sustained server-error rate points to real user impact and avoids noise from harmless events.',
    },
    {
      key: 'observability:q05',
      kind: 'QUIZ',
      prompt:
        'A trace for a slow request shows a 1200 ms handler span containing 25 database spans of about 40 ms each, run one after another. What is the most likely problem?',
      options: [
        'The database is too small and needs a larger plan',
        'The handler is missing a CDN in front of it',
        'An N+1 pattern: one query is issued per item in a loop',
        'The logger writes too many lines and is slowing the handler',
      ],
      answer: 2,
      explanation:
        'Many small sequential queries inside one request is the classic N+1 shape, fixed by batching or a join.',
    },
    {
      key: 'observability:q06',
      kind: 'QUIZ',
      prompt:
        'Lighthouse gives your page 98 on your laptop, yet real users on phones complain it feels slow. What explains the gap?',
      options: [
        'Lab runs use one device and network, while field data reflects real users',
        'Lighthouse scores are random and should be ignored entirely',
        'Users are mistaken because the score proves the page is fast',
        'Production code is always slower than whatever Lighthouse measures on a laptop',
      ],
      answer: 0,
      explanation:
        'Real-user Web Vitals capture the spread of devices and networks that a single lab run cannot.',
    },
    {
      key: 'observability:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these should you never write to logs?',
      options: [
        'Request ID and timestamp',
        'User passwords or tokens',
        'Route name and method',
        'Status code and response time',
      ],
      answer: 1,
      explanation: 'Credentials in logs leak to anyone with log access and are hard to remove.',
    },
    {
      key: 'observability:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What is Sentry mainly used for?',
      options: [
        'Hosting managed databases',
        'Managing DNS records for domains',
        'Compressing images at build time',
        'Error tracking with stack traces',
      ],
      answer: 3,
      explanation: 'Sentry collects exceptions, groups them, and shows stack traces and context.',
    },
    {
      key: 'observability:q09',
      kind: 'RAPID_FIRE',
      prompt: 'In OpenTelemetry, what does a span represent?',
      options: [
        'One timed operation within a trace',
        'A full copy of the request body and headers',
        'A single line in a log file',
        'A deploy of a new release',
      ],
      answer: 0,
      explanation: 'A span is one timed unit of work, and spans nest together to form a trace.',
    },
    {
      key: 'observability:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which Web Vital measures unexpected layout movement?',
      options: ['LCP', 'TTFB', 'CLS', 'FCP'],
      answer: 2,
      explanation:
        'Cumulative Layout Shift scores how much visible content jumps around while loading.',
    },
    {
      key: 'observability:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which log field lets you collect every line from one request together?',
      options: ['Timestamp in UTC', 'Log level', 'Hostname', 'Request ID'],
      answer: 3,
      explanation:
        'A shared request ID ties together all lines produced while handling that request.',
    },
    {
      key: 'observability:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A source map connects what to what?',
      options: [
        'Original source to a database schema file',
        'Minified code back to original source',
        'A URL back to a DNS record',
        'A log line back to a user email',
      ],
      answer: 1,
      explanation:
        'Source maps translate positions in minified output into the original files and lines.',
    },
  ],
  reasoning: [
    {
      key: 'observability:r01',
      prompt:
        'It is 2am. Users report that checkout fails intermittently, and you are on call for a Next.js app on Vercel with Sentry and structured logs. Walk through how you would find the cause, which tool you would open at each step, and how you would confirm your fix worked.',
      rubric: [
        'Starts by scoping the problem: when it began, which route, how many users, and whether a recent deploy lines up.',
        'Uses Sentry or runtime logs to find the error and its stack, relying on source maps for readable frames.',
        'Uses a request ID or trace to follow one failing request across logs and downstream calls.',
        'Forms a hypothesis about root cause, such as a timeout, bad input or a third-party failure, and checks it against evidence.',
        'Verifies the fix by watching the error rate drop after release rather than assuming it worked.',
      ],
    },
    {
      key: 'observability:r02',
      prompt:
        'You are adding logging to a new API route that creates orders. Describe what you would log, which fields every line should carry, what you would deliberately leave out, and how you would pick log levels. Explain how this helps later during an incident.',
      rubric: [
        'Recommends structured (JSON) logs with consistent field names.',
        'Includes correlation fields such as request ID, route, user or order ID, status and duration.',
        'Excludes secrets and personal data such as passwords, tokens and full card details.',
        'Uses levels sensibly: errors for failures needing attention, info for key events, debug off by default.',
        'Connects the design to faster filtering and tracing of a single request during an incident.',
      ],
    },
  ],
};
