import type { StitchItem } from './types';

const JS = 'js-modern';

export const STITCH_ITEMS: StitchItem[] = [
  {
    key: 'stitch:const-immutable',
    skill: JS,
    take: 'Pro tip: declare an object with const and it becomes immutable, so nobody can change it later.',
    replies: [
      'Right, so an array in a const is safe to share anywhere.',
      'const only works on numbers and strings. For objects it is just a naming convention.',
      'const stops the variable from being pointed at something else, but the object inside can still be changed. Object.freeze is what blocks that.',
      'It is let that lets you change an object, and const forbids it, so this is right.',
    ],
    correct: 2,
    rubric: [
      'Says const prevents reassigning the variable (the binding).',
      'Says the properties of a const object can still be changed.',
      'Mentions Object.freeze, or similar, for blocking changes.',
    ],
    explanation:
      'const fixes which value the name points to, not what is inside that value. A const object or array can still be mutated, and Object.freeze is the shallow way to block that.',
  },
  {
    key: 'stitch:loose-equals-speed',
    skill: JS,
    take: 'Fun fact: == and === do the same thing, === is just a tiny bit faster.',
    replies: [
      'They differ in type: == only works on strings and === only on numbers.',
      '=== is the only one that is safe, and == throws an error when the types differ.',
      '=== is only faster in old browsers, so use whichever you like.',
      '== converts the types before comparing, so 0 == "0" is true, while === also compares types, so 0 === "0" is false.',
    ],
    correct: 3,
    rubric: [
      'Says == converts (coerces) the operands to a common type first.',
      'Says === compares without conversion, so a different type means false.',
      'Gives an example such as 0 == "0" being true and 0 === "0" being false.',
    ],
    explanation:
      'The difference is behaviour, not speed. == applies type coercion rules before comparing, which gives surprises like 0 == "" being true, so === is the safer default.',
  },
  {
    key: 'stitch:async-thread',
    skill: JS,
    take: 'An async function runs on its own thread, that is why it does not block the page.',
    replies: [
      'Correct, and await simply pauses that thread until the result is back.',
      'It runs on a worker thread only when it contains a fetch call.',
      'No, JavaScript still runs on one thread. An async function pauses at await and lets other code run, and the rest continues later from the event loop.',
      'It runs on another thread, but only if you also mark it with the worker keyword.',
    ],
    correct: 2,
    rubric: [
      'Says JavaScript code runs on a single thread.',
      'Says await pauses the function and hands control back so other code can run.',
      'Says the waiting itself (network, timers) is done by the browser or runtime, not by JavaScript on another thread.',
    ],
    explanation:
      'An async function does not create a thread. It gives up the single JavaScript thread at each await, so other work can run while the slow operation finishes elsewhere.',
  },
  {
    key: 'stitch:let-hoisting',
    skill: JS,
    take: 'let and const are not hoisted at all, only var is.',
    replies: [
      'let and const are hoisted too, but they stay unusable until their line runs, which is why reading them early throws a ReferenceError.',
      'Right, which is why you can read them anywhere in the block.',
      'They are hoisted to the top of the file, not the block, and start as undefined.',
      'They are not hoisted, and that is why reading them early gives undefined.',
    ],
    correct: 0,
    rubric: [
      'Says let and const declarations are hoisted (the name is known from the start of the block).',
      'Says they are in the temporal dead zone until the declaration runs.',
      'Says reading them early throws a ReferenceError, unlike var which gives undefined.',
    ],
    explanation:
      'Every declaration is hoisted. var starts as undefined, while let and const are uninitialised until their line runs, and touching them in that gap is a ReferenceError.',
  },
  {
    key: 'stitch:pass-by-reference',
    skill: JS,
    take: 'Objects are passed by reference in JavaScript, so if you assign a new object to a parameter, the caller sees it.',
    replies: [
      'Yes, and that is also why a function can never change a number you pass in.',
      'The caller sees it only for arrays, because arrays are special.',
      'Passing an object copies the whole object, so nothing a function does can reach the caller.',
      'The function gets a copy of the reference. Changing the object it points to is visible to the caller, but assigning a new object to the parameter only changes the local name.',
    ],
    correct: 3,
    rubric: [
      'Says the parameter receives a copy of the reference, not the caller variable itself.',
      'Says changing a property of the object is visible to the caller.',
      'Says reassigning the parameter does not change the caller variable.',
    ],
    explanation:
      'JavaScript passes everything by value, and for objects that value is a reference. Mutating through it reaches the caller, but pointing the parameter somewhere else does not.',
  },
  {
    key: 'stitch:null-undefined',
    skill: JS,
    take: 'null and undefined are the same thing, two spellings of "no value".',
    replies: [
      'Same thing, which is why null === undefined is true.',
      'undefined means a variable has no value yet, and null means someone chose to leave it empty. They are different values, and only the loose == treats them as equal.',
      'null is an object and undefined is a function, so they are not the same.',
      'They differ only in older browsers, and modern engines treat them as one.',
    ],
    correct: 1,
    rubric: [
      'Says they are two different values (null === undefined is false).',
      'Says undefined usually means missing or not set, and null is an intentional empty value.',
      'Says == treats them as equal but === does not.',
    ],
    explanation:
      'They are distinct values with different roles. The language uses undefined for things that were never set, and null is what a programmer writes to say empty on purpose.',
  },
  {
    key: 'stitch:setstate-immediate',
    skill: 'react-patterns',
    take: 'In React, setCount(count + 1) changes count immediately, so the next line already sees the new value.',
    replies: [
      'setCount asks React to render again with the new value. The count variable in the current render does not change, so the next line still sees the old one.',
      'Yes, and that is why you can call it three times in a row to add three.',
      'It changes only after a page reload, because state is saved in the browser.',
      'It does change at once, but only inside event handlers and not inside effects.',
    ],
    correct: 0,
    rubric: [
      'Says setting state schedules a re-render rather than changing the variable at once.',
      'Says the count in the current render keeps its old value for the rest of that render.',
      'Mentions the updater form, setCount(c => c + 1), for using the latest value.',
    ],
    explanation:
      'Each render sees its own fixed snapshot of state. A setter queues an update, and the new value only shows up in the next render. The updater form chains updates correctly.',
  },
  {
    key: 'stitch:localstorage-tokens',
    skill: 'web-security',
    take: 'localStorage is a safe place for session tokens, because only my own site can read it.',
    replies: [
      'Only your site can read it, so the token is safe from anything on the page.',
      'Any script running on your page can read it, so one XSS hole or one bad third-party script steals the token. An HttpOnly cookie cannot be read from JavaScript.',
      'It is safe, but you must encrypt the token first with btoa.',
      'It is unsafe because localStorage is cleared when the tab closes, so the user is logged out.',
    ],
    correct: 1,
    rubric: [
      'Says any JavaScript on the page, including injected or third-party scripts, can read localStorage.',
      'Names XSS (cross-site scripting) as the way a token would be stolen.',
      'Suggests an HttpOnly cookie, which scripts cannot read.',
    ],
    explanation:
      'Same-origin only means every script on your origin can read it, and that includes injected ones. HttpOnly cookies keep the token out of reach of scripts.',
  },
  {
    key: 'stitch:zindex-9999',
    skill: 'modern-css',
    take: 'z-index: 9999 always puts an element on top of everything else on the page.',
    replies: [
      'Yes, and a bigger number always wins, so 99999 beats it.',
      'It works only on elements with display: block.',
      'It only compares with elements in the same stacking context. If a parent creates its own context, such as with position and z-index or a transform, the child cannot rise above something outside it.',
      'It always wins, except against elements with a background image.',
    ],
    correct: 2,
    rubric: [
      'Says z-index only competes inside the same stacking context.',
      'Says a parent that creates a stacking context (z-index, transform, opacity) traps its children.',
      'Says the fix is to change the parent or move the element, not to raise the number.',
    ],
    explanation:
      'z-index is ranked per stacking context. A child inside a low-ranked parent context stays below anything the parent is below, however big its number is.',
  },
  {
    key: 'stitch:status-200-errors',
    skill: 'api-design',
    take: 'It is fine to return status 200 with { "error": "..." } in the body. Status codes are decoration, clients read the body anyway.',
    replies: [
      'Fine, since fetch throws on any status that is not 200, so clients will see it.',
      'Status codes are for browsers only, and mobile apps always ignore them.',
      'Use 500 for every error, so that nothing is ever mistaken for success.',
      'Clients, caches, retry logic and monitoring all act on the status. A 200 tells them the call worked, so errors should use 4xx for the caller and 5xx for the server.',
    ],
    correct: 3,
    rubric: [
      'Says tools such as clients, caches, proxies and monitoring read the status code.',
      'Says a 200 tells them the request succeeded, so an error hidden in a 200 is treated as success.',
      'Says to use 4xx for caller mistakes and 5xx for server faults.',
    ],
    explanation:
      'The status is the part of the response everything between you and the client understands. Hiding failures in a 200 breaks retries, alerts and caching, and makes every client write extra code.',
  },
];
