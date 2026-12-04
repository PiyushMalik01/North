import type { StitchItem } from './types';

const JS = 'js-modern';

export const STITCH_ITEMS: StitchItem[] = [
  {
    key: 'stitch:const-immutable',
    skill: JS,
    take: 'Pro tip: declare an object with const and it becomes immutable, so nobody can change it later.',
    replies: [
      'Right, so an array declared with const is safe to share anywhere, because nobody can change what is inside it.',
      'const only locks numbers and strings. For objects it is just a naming convention that the engine ignores.',
      'const only stops the name from pointing at a different value. The object it points to can still be changed.',
      'It is let that allows changing an object, and const forbids it, so Nor is right and the rule holds for every value.',
    ],
    correct: 2,
    rubric: [
      'Says const stops the name from being reassigned to another value (the binding).',
      'Says the properties of a const object can still be changed.',
    ],
    explanation:
      'const fixes which value the name points to, not what is inside that value. A const object or array can still be mutated, and Object.freeze is the shallow way to block that.',
  },
  {
    key: 'stitch:loose-equals-speed',
    skill: JS,
    take: 'Fun fact: == and === do the same thing, === is just a tiny bit faster.',
    replies: [
      'They differ in type: == only works on strings, and === only works on numbers, so pick by what you compare.',
      '=== is the only safe one, because == throws an error whenever the two sides do not have the same type.',
      '=== is only faster in very old browsers, so modern code can use whichever of the two it likes best.',
      '== converts the types first, so 0 == "0" is true. === also compares the types, so 0 === "0" is false.',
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
      'Correct, and await just pauses that thread until the result comes back, then lets it carry on from there.',
      'It runs on a worker thread, but only when the function body contains a fetch call or a timer inside it.',
      'No, there is still one thread. At await the function pauses so other code can run, and it resumes later.',
      'It runs on another thread, but only if you also mark the function with the special worker keyword first.',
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
    take: 'let and const are not hoisted like var is, so the engine knows nothing about them until their line runs.',
    replies: [
      'They are hoisted too, but unusable until their line runs. Reading one early throws a ReferenceError.',
      'Right, the engine only learns about them when their line runs, which is why you can read them anywhere in the block.',
      'They are hoisted to the top of the file instead of the block, and they start out as undefined like var does.',
      'They are not hoisted at all, and reading one early just gives undefined, the same as it would with a var.',
    ],
    correct: 0,
    rubric: [
      'Says let and const declarations are hoisted: the name is known from the start of the block.',
      'Says they cannot be used until the declaration runs (the temporal dead zone).',
      'Says reading them early throws a ReferenceError, unlike var, which gives undefined.',
    ],
    explanation:
      'Every declaration is hoisted. var starts as undefined, while let and const are uninitialised until their line runs, and touching them in that gap is a ReferenceError.',
  },
  {
    key: 'stitch:pass-by-reference',
    skill: JS,
    take: 'Objects are passed by reference in JavaScript, so if you assign a new object to a parameter, the caller sees it.',
    replies: [
      'Yes, and that is also why a function can never change a number or a string that you pass in as an argument.',
      'The caller only sees it for arrays, because arrays are special objects that JavaScript always shares by reference.',
      'Passing an object copies the whole object, so nothing a function does with it can ever reach the caller variable.',
      'The parameter holds a copy of the reference. Changing the object shows to the caller; a new assignment does not.',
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
      'They are the same thing, which is why null === undefined is true, and you can use either one anywhere.',
      'undefined means never set, null means empty on purpose. They differ, and only == treats them as equal.',
      'null is an object and undefined is a function, which is the real reason why the two can never be the same thing.',
      'They differ only in older browsers, and modern engines treat the two as one single value in every case.',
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
      'setCount queues a re-render. The count in this render does not change, so the next line sees the old value.',
      'Yes, and that is why you can call it three times in a row and get three added to the count from one click.',
      'It only changes after a page reload, because React saves the state in the browser between two visits.',
      'It does change at once, but only inside event handlers; inside effects it waits until the next render happens.',
    ],
    correct: 0,
    rubric: [
      'Says setting state schedules a re-render rather than changing the variable at once.',
      'Says the count in the current render keeps its old value for the rest of that render.',
    ],
    explanation:
      'Each render sees its own fixed snapshot of state. A setter queues an update, and the new value only shows up in the next render. The updater form chains updates correctly.',
  },
  {
    key: 'stitch:localstorage-tokens',
    skill: 'web-security',
    take: 'localStorage is a safe place for session tokens, because only my own site can read it.',
    replies: [
      'Only your site can read it, so the token is safe from everything that runs on the page, including other scripts.',
      'Any script on your page can read it, so a single XSS hole or bad third-party script steals the token.',
      'It is safe as long as you encrypt the token first with btoa before you store it in localStorage.',
      'It is unsafe because localStorage is cleared when the tab closes, so the user would be logged out.',
    ],
    correct: 1,
    rubric: [
      'Says any JavaScript on the page, including injected or third-party scripts, can read localStorage.',
      'Says an injected or third-party script (XSS) could therefore read and steal the token.',
    ],
    explanation:
      'Same-origin only means every script on your origin can read it, and that includes injected ones. HttpOnly cookies keep the token out of reach of scripts.',
  },
  {
    key: 'stitch:zindex-9999',
    skill: 'modern-css',
    take: 'z-index: 9999 always puts an element on top of everything else on the page.',
    replies: [
      'Yes, and a bigger number always wins, so 99999 beats it, and 999999 beats that one in turn, so keep adding nines.',
      'It only works on elements with display: block, so on a flex item or an inline element the value is simply ignored.',
      'z-index only ranks inside one stacking context. A parent that forms its own, like a transform, caps its children.',
      'It always wins, except against elements that have a background image set, which are drawn on top of it.',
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
      'Fine, since fetch throws on any status that is not 200, so clients will always notice the error in the body.',
      'Status codes are for browsers only, and mobile apps or other servers always ignore them completely, so skip them.',
      'Use 500 for every error, so that nothing is ever mistaken for success, whoever the caller happens to be.',
      'Clients, caches and monitoring act on the status, so 200 means success. Use 4xx for callers, 5xx for servers.',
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
