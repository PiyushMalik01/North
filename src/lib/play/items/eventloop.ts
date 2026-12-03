import type { EventLoopItem } from './types';

const SKILL = 'js-modern';

export const EVENT_LOOP_ITEMS: EventLoopItem[] = [
  {
    key: 'loop:timer-and-microtasks',
    skill: SKILL,
    title: 'A timer against two microtasks',
    code:
      "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nqueueMicrotask(() => console.log('D'));\nconsole.log('E');",
    calls: [
      { label: "console.log('A')", lane: 'sync' },
      { label: 'setTimeout cb', lane: 'macrotask' },
      { label: 'promise.then cb', lane: 'microtask' },
      { label: 'queueMicrotask cb', lane: 'microtask' },
      { label: "console.log('E')", lane: 'sync' },
    ],
    logOrder: ['A', 'E', 'C', 'D', 'B'],
    explanation:
      'The plain code runs first. Then all the microtasks run, in the order they were queued, and the timer callback runs last.',
  },
  {
    key: 'loop:two-timers-and-a-chain',
    skill: SKILL,
    title: 'Two timers and a promise chain',
    code:
      "setTimeout(() => console.log('timer 1'), 0);\nsetTimeout(() => console.log('timer 2'), 0);\nPromise.resolve()\n  .then(() => console.log('then 1'))\n  .then(() => console.log('then 2'));\nconsole.log('sync');",
    calls: [
      { label: 'setTimeout cb 1', lane: 'macrotask' },
      { label: 'setTimeout cb 2', lane: 'macrotask' },
      { label: 'promise.then cb 1', lane: 'microtask' },
      { label: 'promise.then cb 2', lane: 'microtask' },
      { label: "console.log('sync')", lane: 'sync' },
    ],
    logOrder: ['sync', 'then 1', 'then 2', 'timer 1', 'timer 2'],
    explanation:
      'The second then is queued as soon as the first one finishes, and the microtasks are all emptied before any timer runs.',
  },
  {
    key: 'loop:async-function',
    skill: SKILL,
    title: 'An async function pauses at await',
    code:
      "async function run() {\n  console.log('run start');\n  await null;\n  console.log('run end');\n}\nconsole.log('before');\nrun();\nconsole.log('after');\nsetTimeout(() => console.log('timeout'), 0);",
    calls: [
      { label: "console.log('run start')", lane: 'sync' },
      { label: "console.log('run end')", lane: 'microtask' },
      { label: "console.log('before')", lane: 'sync' },
      { label: "console.log('after')", lane: 'sync' },
      { label: 'setTimeout cb', lane: 'macrotask' },
    ],
    logOrder: ['before', 'run start', 'after', 'run end', 'timeout'],
    explanation:
      'run() starts straight away and pauses at await. The rest of the function becomes a microtask, which runs before the timer.',
  },
  {
    key: 'loop:microtask-in-timer',
    skill: SKILL,
    title: 'A promise made inside a timer',
    code:
      "setTimeout(() => {\n  console.log('t1');\n  Promise.resolve().then(() => console.log('m1'));\n}, 0);\nsetTimeout(() => console.log('t2'), 0);\nPromise.resolve().then(() => console.log('m0'));\nconsole.log('s');",
    calls: [
      { label: "console.log('t1')", lane: 'macrotask' },
      { label: 'promise.then cb m1', lane: 'microtask' },
      { label: "console.log('t2')", lane: 'macrotask' },
      { label: 'promise.then cb m0', lane: 'microtask' },
      { label: "console.log('s')", lane: 'sync' },
    ],
    logOrder: ['s', 'm0', 't1', 'm1', 't2'],
    explanation:
      'After each timer callback finishes, the microtasks are emptied before the next timer starts. So m1 runs before t2.',
  },
  {
    key: 'loop:timer-delays',
    skill: SKILL,
    title: 'Timers with different delays',
    code:
      "console.log('1');\nsetTimeout(() => console.log('2'), 10);\nsetTimeout(() => console.log('3'), 0);\nPromise.resolve().then(() => console.log('4'));\nconsole.log('5');",
    calls: [
      { label: "console.log('1')", lane: 'sync' },
      { label: 'setTimeout cb (10 ms)', lane: 'macrotask' },
      { label: 'setTimeout cb (0 ms)', lane: 'macrotask' },
      { label: 'promise.then cb', lane: 'microtask' },
      { label: "console.log('5')", lane: 'sync' },
    ],
    logOrder: ['1', '5', '4', '3', '2'],
    explanation:
      'The plain code runs first and the promise callback next. Of the two timers, the one with the shorter delay is ready first, whatever order they were written in.',
  },
  {
    key: 'loop:promise-executor',
    skill: SKILL,
    title: 'The promise executor runs at once',
    code:
      "console.log('start');\nnew Promise((resolve) => {\n  console.log('executor');\n  resolve('done');\n}).then((v) => console.log(v));\nsetTimeout(() => console.log('timer'), 0);\nconsole.log('end');",
    calls: [
      { label: "console.log('start')", lane: 'sync' },
      { label: "console.log('executor')", lane: 'sync' },
      { label: 'promise.then cb', lane: 'microtask' },
      { label: 'setTimeout cb', lane: 'macrotask' },
      { label: "console.log('end')", lane: 'sync' },
    ],
    logOrder: ['start', 'executor', 'end', 'done', 'timer'],
    explanation:
      'The function given to new Promise runs immediately, as plain code. Only the then callback waits, as a microtask, and the timer waits longest.',
  },
];
