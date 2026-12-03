import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'caching-rendering',
  choice: [
    {
      key: 'caching-rendering:q01',
      kind: 'QUIZ',
      prompt:
        'A function has `"use cache"` and calls `cacheTag("product-7")` for product 7. An admin Server Action then edits that product. Which call inside the action makes the next read of product 7 fresh at once?',
      options: [
        '`cacheLife("seconds")`',
        '`updateTag("product-7")`',
        '`cacheTag("product-7")`',
        '`router.replace("/product-7")`',
      ],
      answer: 1,
      explanation:
        'updateTag expires the tagged entry immediately from a Server Action, so the same user reads their own write.',
    },
    {
      key: 'caching-rendering:q02',
      kind: 'QUIZ',
      prompt:
        'A function marked `"use cache"` calls `cookies()` inside its body to read the user id. What happens?',
      options: [
        'It works and the cookie value becomes part of the cache key',
        'It works, but the result is never actually cached',
        'It caches one result and shares it with every user',
        'It errors, so read cookies outside and pass them in',
      ],
      answer: 3,
      explanation:
        'Request-time APIs are not allowed inside a cached scope, so you read them outside and pass the value as an argument.',
    },
    {
      key: 'caching-rendering:q03',
      kind: 'QUIZ',
      prompt:
        'A `"use cache"` function `getPrice(id)` is called once with `1` and once with `2`. How many cache entries are there?',
      options: [
        'Two, because arguments are part of the cache key',
        'One, because the second call overwrites the first',
        'One, because arguments are ignored for the key',
        'None, because arguments turn caching off',
      ],
      answer: 0,
      explanation:
        'The arguments are serialized into the cache key, so each distinct input gets its own entry.',
    },
    {
      key: 'caching-rendering:q04',
      kind: 'QUIZ',
      prompt:
        'A route needs the `fs` module and a native database driver. Which runtime should it use?',
      options: [
        'Edge, because it starts faster',
        'Edge, with a polyfill added for fs',
        'Node.js, which supports the full Node APIs',
        'Either one, because the runtime makes no difference',
      ],
      answer: 2,
      explanation:
        'The edge runtime only offers a subset of web APIs, so native modules and fs need the Node.js runtime.',
    },
    {
      key: 'caching-rendering:q05',
      kind: 'QUIZ',
      prompt:
        'A page uses ISR with `revalidate = 60`. It was built at minute 0, and a visitor arrives at minute 5. What do they get?',
      options: [
        'A fresh page that is built before the response is sent',
        'The cached page, while a rebuild starts in the background',
        'An error until the next scheduled build finishes',
        'The cached page, which never updates after the first build',
      ],
      answer: 1,
      explanation:
        'ISR serves the stale page immediately and regenerates it in the background for the next visitor.',
    },
    {
      key: 'caching-rendering:q06',
      kind: 'QUIZ',
      prompt:
        'A pricing page is cached with `cacheLife("hours")`. Marketing wants edits live in seconds without giving up the long cache. What is the best approach?',
      options: [
        'Switch every page to the `"seconds"` profile',
        'Turn caching off for the whole route on every request',
        'Delete the build output and redeploy each time',
        'Tag the entry and invalidate that tag on each edit',
      ],
      answer: 3,
      explanation:
        'Tag-based invalidation keeps the long cache and refreshes only the affected entry when content changes.',
    },
    {
      key: 'caching-rendering:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which directive makes a function result cacheable in Next 16?',
      options: ['`"use cache"`', '`"use memo"`', '`"use static"`', '`"use server"`'],
      answer: 0,
      explanation: 'The "use cache" directive opts a function, component or file into caching.',
    },
    {
      key: 'caching-rendering:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which call attaches a label to a cache entry for later invalidation?',
      options: ['`cacheLife`', '`updateTag`', '`cacheTag`', '`revalidate`'],
      answer: 2,
      explanation: 'cacheTag labels the entry, and the tag is then used to invalidate it.',
    },
    {
      key: 'caching-rendering:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which runtime gives you the full Node.js API set?',
      options: ['Edge runtime', 'Service worker', 'Browser runtime', 'Node.js runtime'],
      answer: 3,
      explanation:
        'Only the Node.js runtime exposes all Node APIs, unlike the limited edge runtime.',
    },
    {
      key: 'caching-rendering:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Where can you call `updateTag`?',
      options: [
        'Only inside Server Actions',
        'Inside any Client Component',
        'Inside `"use cache"` functions',
        'Inside `middleware` files',
      ],
      answer: 0,
      explanation:
        'updateTag is limited to Server Actions because it gives read-your-own-writes behavior.',
    },
    {
      key: 'caching-rendering:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Why does a CDN make a cached page load faster?',
      options: [
        'It compresses JavaScript into smaller bundles on each build',
        'It runs your database queries in parallel',
        'It serves a copy from a location near the visitor',
        'It skips the TLS handshake for repeat visits',
      ],
      answer: 2,
      explanation:
        'A CDN keeps copies at many locations, so the response travels a shorter distance.',
    },
    {
      key: 'caching-rendering:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does ISR stand for?',
      options: [
        'Instant Server-Side Rendering',
        'Incremental Static Regeneration',
        'Isolated Server Streaming Runtime',
        'Indexed Static Route Generation',
      ],
      answer: 1,
      explanation:
        'ISR means Incremental Static Regeneration: static pages rebuilt on demand or on a timer.',
    },
  ],
  reasoning: [
    {
      key: 'caching-rendering:r01',
      prompt:
        'A product listing page takes 1.8 seconds to respond because it queries a slow database on every request. Describe how you would use `"use cache"`, a tag and a lifetime to speed it up, how an admin edit to one product should be reflected, and how you would prove the change helped.',
      rubric: [
        'Adds "use cache" to the data function and gives it a sensible cacheLife profile for how often the data changes.',
        'Tags entries per product so an admin Server Action can invalidate only the changed one with updateTag or revalidateTag.',
        'Explains that only that entry is refreshed while other products stay cached.',
        'Measures TTFB before and after to confirm the improvement.',
      ],
    },
    {
      key: 'caching-rendering:r02',
      prompt:
        'After a deploy, users report that one customer sometimes sees another customer name in the header, and prices stay old for hours. Locally everything looks right. Describe how you would debug this, which caching mistakes you suspect, and how you would fix each one.',
      rubric: [
        'Suspects that per-user data is cached in a shared scope, so one cached result is served to everyone.',
        'Proposes reading cookies or headers outside the cached function and passing the user id as an argument so it is part of the key.',
        'Suspects a missing tag or too long a cacheLife for prices, and adds invalidation on update.',
        'Explains why it works locally, such as no CDN and a dev server that does not cache like production.',
      ],
    },
  ],
};
