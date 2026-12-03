import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'observability',
  choice: [
    {
      key: 'observability:p01',
      kind: 'QUIZ',
      prompt:
        'Your alert fires 40 times a night and the team starts to ignore it. What is the best fix?',
      options: [
        'Mute the alert channel at night',
        'Alert only when a person must take action',
        'Add more alerts so nothing is missed',
        'Send each alert to the whole team',
      ],
      answer: 1,
      explanation:
        'Noisy alerts get ignored, so alerts should be rare and tied to something a person must act on.',
    },
    {
      key: 'observability:p02',
      kind: 'QUIZ',
      prompt:
        'A service handles millions of requests and storing every trace is too costly. What is a common approach?',
      options: [
        'Delete every trace that is older than one minute',
        'Keep only the traces of the requests that succeeded',
        'Turn tracing off for the whole production system',
        'Sample the traces, but keep every slow or failed one',
      ],
      answer: 3,
      explanation: 'Sampling cuts the cost while still keeping the most useful traces.',
    },
    {
      key: 'observability:p03',
      kind: 'QUIZ',
      prompt:
        'Sentry shows that a new error first appeared in release 1.4.2. What does this help you find?',
      options: [
        'Which user first caused the bug',
        'Which browser is the oldest in use',
        'Which deploy introduced the bug',
        'How many servers you are running',
      ],
      answer: 2,
      explanation: 'Tagging errors with the release tells you which change started the problem.',
    },
    {
      key: 'observability:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does a p95 latency of 300 ms mean?',
      options: [
        '95 percent of requests finished within 300 ms',
        'The average request takes 300 ms to finish',
        '95 requests took exactly 300 ms each',
        '5 percent of all requests failed in 300 ms',
      ],
      answer: 0,
      explanation: 'A percentile gives the time under which that share of requests completed.',
    },
    {
      key: 'observability:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these log levels is the most severe?',
      options: ['`info`', '`error`', '`debug`', '`warn`'],
      answer: 1,
      explanation: 'Error sits above warn, info and debug in severity.',
    },
    {
      key: 'observability:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What is a trace in OpenTelemetry?',
      options: [
        'A copy of your source code at release time',
        'A list of every user of the service',
        'The path of one request through the services',
        'One single error message from the logs',
      ],
      answer: 2,
      explanation:
        'A trace ties together the spans of a single request as it moves through a system.',
    },
  ],
};
