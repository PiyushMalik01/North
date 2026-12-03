import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'js-modern',
  choice: [
    {
      key: 'js-modern:q01',
      kind: 'QUIZ',
      prompt:
        'Where `log` prints its argument, what order does this print? `log("a"); setTimeout(() => log("b")); Promise.resolve().then(() => log("c")); log("d");`',
      options: ['a, b, c, d', 'a, d, b, c', 'a, d, c, b', 'a, c, d, b'],
      answer: 2,
      explanation:
        'Synchronous code runs first, then the promise callback (a microtask), then the timer callback (a macrotask).',
    },
    {
      key: 'js-modern:q02',
      kind: 'QUIZ',
      prompt:
        'What does this log, where `log` prints its argument? `for (var i = 0; i < 3; i++) { setTimeout(() => log(i)); }`',
      options: ['0, 1, 2', '3, 3, 3', '2, 2, 2', '0, 0, 0'],
      answer: 1,
      explanation:
        'var is function scoped, so every callback closes over the same i, which is 3 by the time the timers fire.',
    },
    {
      key: 'js-modern:q03',
      kind: 'QUIZ',
      prompt:
        'A search box fires a fetch on every keystroke, and sometimes an older slow response overwrites a newer one. What is the best fix?',
      options: [
        'Abort the previous request through an AbortController signal on the next fetch',
        'Wrap each fetch in try and catch so a slow response cannot throw errors',
        'Add await before every fetch so they all run strictly in sequence',
        'Increase the debounce delay until responses always come back in order',
      ],
      answer: 0,
      explanation:
        'Aborting the stale request stops it from resolving late and overwriting the newer results.',
    },
    {
      key: 'js-modern:q04',
      kind: 'QUIZ',
      prompt:
        'Two independent API calls each take about 1 second. What is the total time of `const a = await f1(); const b = await f2();`?',
      options: [
        'About 1 second, because await never blocks other work',
        'About 1 second, because async functions always run in parallel',
        'About 0.5 seconds, because the engine splits the work across several cores',
        'About 2 seconds, because the second call starts after the first resolves',
      ],
      answer: 3,
      explanation:
        'Sequential awaits serialize the work, so independent calls should start together and use Promise.all.',
    },
    {
      key: 'js-modern:q05',
      kind: 'QUIZ',
      prompt:
        'After `const copy = { ...obj }` where `obj = { list: [1] }`, you run `copy.list.push(2)`. What is `obj.list`?',
      options: [
        '`[1]`, because spread makes a deep copy of every nested value and array',
        '`[1, 2]`, because spread copies one level and the array is shared',
        '`[1, 2]`, because push always changes both objects at once',
        'An error, because spread objects are frozen after copying',
      ],
      answer: 1,
      explanation:
        'Spread is a shallow copy, so nested objects are shared and structuredClone is needed for a deep copy.',
    },
    {
      key: 'js-modern:q06',
      kind: 'QUIZ',
      prompt: 'What does `[...g()]` return for `function* g() { yield 1; yield 2; return 3; }`?',
      options: ['`[1, 2]`', '`[1, 2, 3]`', '`[3]`', '`[1, 2, undefined]`'],
      answer: 0,
      explanation:
        'Spread consumes yielded values only, and the return value is not part of the iteration.',
    },
    {
      key: 'js-modern:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What does `typeof null` return?',
      options: ['"null"', '"undefined"', '"none"', '"object"'],
      answer: 3,
      explanation: 'It is a historical quirk of the language that still holds today.',
    },
    {
      key: 'js-modern:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which keyword creates a block-scoped variable that cannot be reassigned?',
      options: ['`var`', '`let`', '`const`', '`static`'],
      answer: 2,
      explanation: 'const is block scoped and its binding cannot be reassigned.',
    },
    {
      key: 'js-modern:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What is `[1, 2, 3].map((x) => x * 2)`?',
      options: ['`[1, 2, 3]`', '`[2, 4, 6]`', '`6`', '`[1, 4, 9]`'],
      answer: 1,
      explanation: 'map returns a new array with the callback applied to each element.',
    },
    {
      key: 'js-modern:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Where can `await` be used?',
      options: [
        'Inside any plain function or arrow callback',
        'Inside any loop body, even in a script',
        'In an async function or module top level',
        'Directly inside a class field initializer',
      ],
      answer: 2,
      explanation: 'await needs an async context, and modules allow it at the top level.',
    },
    {
      key: 'js-modern:q11',
      kind: 'RAPID_FIRE',
      prompt: 'When does `Promise.all` reject?',
      options: [
        'Only when all promises reject',
        'Never, it collects errors in an array',
        'When the first promise resolves',
        'As soon as any one promise rejects',
      ],
      answer: 3,
      explanation: 'It fails fast on the first rejection.',
    },
    {
      key: 'js-modern:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What does `fetch()` return?',
      options: [
        'A Promise of a Response',
        'A parsed JSON object of the body',
        'A string of the response text',
        'Nothing, it takes a callback',
      ],
      answer: 0,
      explanation: 'You still call response.json() or text() to read the body.',
    },
  ],
  reasoning: [
    {
      key: 'js-modern:r01',
      prompt:
        'A search-as-you-type box sometimes shows results for an older query after a newer one. Explain why this race happens and how you would fix it with Fetch and AbortController.',
      rubric: [
        'Explains that responses can arrive out of order because network time varies',
        'Creates an AbortController per request and aborts the previous one when a new query starts',
        'Passes controller.signal to fetch and handles the AbortError so it is not shown as a failure',
        'Mentions a guard such as debouncing as a complement, not a replacement',
      ],
    },
    {
      key: 'js-modern:r02',
      prompt:
        "A function loads a user, then that user's posts, then the comments for each post, using nested `.then` chains, and some errors vanish silently. Describe how you would restructure it with async/await, including error handling and what should run in parallel.",
      rubric: [
        'Uses async/await to read top to bottom, awaiting user then posts',
        'Runs independent comment requests together with Promise.all rather than awaiting in a loop',
        'Wraps the flow in try and catch (or handles rejections) so errors surface',
        'Explains why: dependent steps stay sequential while independent ones overlap, saving time',
      ],
    },
  ],
};
