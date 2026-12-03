import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'observability',
  choice: [
    {
      key: 'observability:p01',
      kind: 'QUIZ',
      prompt:
        'A Sentry issue shows 5000 events, all with the same stack trace, instead of 5000 separate issues. What makes that possible?',
      options: [
        'Sentry deletes every error after the first one',
        'It groups events with the same stack trace into one issue',
        'Sentry only records errors from one user at a time',
        'Sentry merges errors that happened on the same day',
      ],
      answer: 1,
      explanation:
        'Events with the same stack trace share one issue, and its count goes up with each repeat.',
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
        'Your site went down at night and you only learned of it from a customer email. Which tool would have told you first?',
      options: [
        'A Web Vitals report that was sent last week',
        'Source maps that were uploaded for each release',
        'An uptime monitor that checks the site and alerts you',
        'A longer retention period for the old log files',
      ],
      answer: 2,
      explanation:
        'An uptime monitor probes the site from outside on a schedule and alerts you when it stops answering.',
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
      explanation: 'A trace is the whole story of one request from start to finish.',
    },
  ],
};
