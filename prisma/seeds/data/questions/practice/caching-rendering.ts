import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'caching-rendering',
  choice: [
    {
      key: 'caching-rendering:p01',
      kind: 'QUIZ',
      prompt:
        'A response has `Cache-Control: s-maxage=60, stale-while-revalidate=300`. What does `s-maxage` apply to?',
      options: [
        'Shared caches such as a CDN, and not the browser cache',
        'Only the private cache that lives inside the browser',
        'Only the cache used for database queries on the server',
        'Only requests that were sent over the HTTP/3 protocol',
      ],
      answer: 0,
      explanation: 's-maxage sets the freshness time for shared caches like a CDN edge.',
    },
    {
      key: 'caching-rendering:p02',
      kind: 'QUIZ',
      prompt: 'Why does an Edge function usually start faster than a Node serverless function?',
      options: [
        'It always runs inside the browser of the visitor',
        'It skips every network request that a Node function makes',
        'It runs in a light isolate, not a full Node process',
        'It caches every response for ever and never recomputes it',
      ],
      answer: 2,
      explanation:
        'Edge runtimes use small isolates, which start quickly but support fewer Node APIs.',
    },
    {
      key: 'caching-rendering:p03',
      kind: 'QUIZ',
      prompt:
        'A page uses ISR with `revalidate = 60`. It was built 20 seconds ago, and 1000 visitors arrive within the next few seconds. How many times is the page rebuilt?',
      options: [
        'Once for every visitor',
        'None, because they all get the cached page',
        'Once, on the first visitor, and the rest wait',
        'Once every second until the minute ends',
      ],
      answer: 1,
      explanation: 'Within the revalidate window the cached page is served without any rebuild.',
    },
    {
      key: 'caching-rendering:p04',
      kind: 'RAPID_FIRE',
      prompt: 'What does the response header `Vary: Accept-Language` tell a cache?',
      options: [
        'Never store this response in any cache',
        'Translate the page for each visitor itself',
        'Keep a single copy and ignore the language',
        'Keep a separate copy for each language value',
      ],
      answer: 3,
      explanation:
        'Vary lists request headers that change the response, so caches store one copy per value.',
    },
    {
      key: 'caching-rendering:p05',
      kind: 'RAPID_FIRE',
      prompt: 'A CDN response is marked `HIT`. What does that mean?',
      options: [
        'The edge answered from its stored copy',
        'The origin server crashed while handling it',
        'The request was blocked by the edge firewall',
        'The page was rebuilt for you',
      ],
      answer: 0,
      explanation: 'A hit means the edge node already had a copy and did not need the origin.',
    },
    {
      key: 'caching-rendering:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which page is the best fit for ISR?',
      options: [
        'A bank balance page that is different for each user',
        'A product page that changes a few times a day',
        'A live chat room',
        'A page that checks a fresh cookie on every request',
      ],
      answer: 1,
      explanation: 'ISR suits shared pages that change now and then and can be a little stale.',
    },
  ],
};
