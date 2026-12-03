import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'api-design',
  choice: [
    {
      key: 'api-design:q01',
      kind: 'QUIZ',
      prompt:
        'A client calls `POST /orders`, the request times out, and the client retries. Some customers are charged twice. What is the best fix?',
      options: [
        'Tell clients to never retry a request that timed out',
        'Return a 500 status as soon as a request gets slow',
        'Require an Idempotency-Key header and store each result',
        'Add rate limiting so retries arrive more slowly over time',
      ],
      answer: 2,
      explanation:
        'An idempotency key lets the server recognise a retry and return the first result instead of creating a second order.',
    },
    {
      key: 'api-design:q02',
      kind: 'QUIZ',
      prompt:
        'A feed gets new posts every second. Users paging with `?offset=20&limit=20` see duplicates between pages. What is the best fix?',
      options: [
        'Use cursor pagination from the last item seen',
        'Raise the limit so there are far fewer pages to load',
        'Cache every page in the CDN for a full hour',
        'Sort the feed oldest first instead of newest first',
      ],
      answer: 0,
      explanation:
        'New rows shift offsets, while a cursor anchors the next page to a specific item so nothing repeats or is skipped.',
    },
    {
      key: 'api-design:q03',
      kind: 'QUIZ',
      prompt:
        'You wrote a Server Action that deletes a todo, called only from your own form. Which statement is correct?',
      options: [
        'Client-side validation is enough because only your UI calls it',
        'It is private to your app, so it needs no auth check or validation',
        'It only runs in the browser bundle, so its inputs are safe to trust',
        'It is a public POST endpoint, so validate input and check auth inside',
      ],
      answer: 3,
      explanation:
        'Server Actions compile to endpoints anyone can call directly, so the server must validate input and authorize every call.',
    },
    {
      key: 'api-design:q04',
      kind: 'QUIZ',
      prompt: 'Which route is the best REST design for fetching the orders that belong to user 5?',
      options: [
        '`GET /getOrders?user=5`',
        '`GET /users/5/orders`',
        '`POST /users/5/orders/list`',
        '`GET /orders/fetchByUser/5`',
      ],
      answer: 1,
      explanation:
        'REST models nouns as resources and lets the HTTP method be the verb, so a nested collection with GET reads naturally.',
    },
    {
      key: 'api-design:q05',
      kind: 'QUIZ',
      prompt:
        'A signup request has an invalid email. Which response is the best API design for the client?',
      options: [
        '200 with `{ ok: false }` and no further detail',
        '500 with the full server stack trace in the body text',
        '404 with the message "not found" for the email field',
        '422 or 400 with an error code and per-field messages',
      ],
      answer: 3,
      explanation:
        'A client error status plus a predictable JSON envelope lets the UI show field errors without leaking server internals.',
    },
    {
      key: 'api-design:q06',
      kind: 'QUIZ',
      prompt:
        'Your Next.js frontend and API live in one TypeScript repo. What is the main thing tRPC gives you over hand-written fetch calls to REST routes?',
      options: [
        'Shared input and output types with no codegen step',
        'Public documentation that third-party developers can read',
        'A faster binary protocol between browser and server',
        'Built-in HTTP caching and revalidation for every procedure',
      ],
      answer: 0,
      explanation:
        'tRPC infers client types directly from server procedures, so a change on the server shows up as a type error in the caller.',
    },
    {
      key: 'api-design:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which status code means a resource was created?',
      options: ['200', '201', '204', '302'],
      answer: 1,
      explanation: '201 Created is the standard response after a successful creation.',
    },
    {
      key: 'api-design:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which of these is idempotent by definition?',
      options: [
        'POST that creates a row',
        'POST with a random id',
        'DELETE',
        'PATCH that increments a counter',
      ],
      answer: 2,
      explanation:
        'Deleting the same resource twice leaves the same end state, so DELETE is idempotent, unlike a creating POST.',
    },
    {
      key: 'api-design:q09',
      kind: 'RAPID_FIRE',
      prompt: 'A request arrives with no valid session. Which status fits best?',
      options: ['401', '403', '404', '409'],
      answer: 0,
      explanation:
        '401 means the caller is not authenticated, while 403 means signed in but not allowed.',
    },
    {
      key: 'api-design:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which status code signals that the client has been rate limited?',
      options: ['400', '408', '429', '503'],
      answer: 2,
      explanation: '429 Too Many Requests is the status designed for rate limiting.',
    },
    {
      key: 'api-design:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Who benefits most from a REST API instead of Server Actions?',
      options: [
        'Only the page component that renders the form',
        'Only teams that have chosen to avoid TypeScript',
        'Only the build step that bundles the app',
        'Mobile apps and other clients outside your repo',
      ],
      answer: 3,
      explanation:
        'Server Actions are tied to your own Next.js app, while REST is a stable contract any client can call.',
    },
    {
      key: 'api-design:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does a cursor-paginated response usually include to get the next page?',
      options: [
        'A total row count only',
        'A nextCursor for the next page',
        'A growing offset number',
        'A new endpoint URL for each page',
      ],
      answer: 1,
      explanation:
        'The client sends the returned cursor back to continue exactly where the last page ended.',
    },
  ],
  reasoning: [
    {
      key: 'api-design:r01',
      prompt:
        'You must expose a create-todo mutation to your own Next.js app and also to a future mobile app. Compare using a Server Action, a tRPC procedure and a REST route handler, and explain which you would use for each client and why.',
      rubric: [
        'Explains that Server Actions and tRPC fit a TypeScript web client that shares code and types with the server.',
        'Explains that a REST route suits a mobile app or any client outside the repo because it is a stable, language-neutral contract.',
        'Notes that all of them are reachable over the network, so each needs validation and an auth check.',
        'Suggests sharing one validation schema, such as Zod, or one service function across the entry points.',
        'Gives a clear recommendation rather than only listing features.',
      ],
    },
    {
      key: 'api-design:r02',
      prompt:
        'Customers report being charged twice when their network drops during checkout. Describe how you would design the endpoint so a retry is safe, what the server stores, and what happens when the same request arrives twice.',
      rubric: [
        'Identifies the root cause: the client cannot tell whether the first request succeeded, so it retries a non-idempotent POST.',
        'Describes a client-generated idempotency key sent with the request.',
        'Says the server stores the key with the outcome and returns the saved response for a repeat.',
        'Handles a key reused with a different body, or two requests in flight at once, for example with a unique constraint.',
        'Mentions that keys expire after a sensible window.',
      ],
    },
  ],
};
