/**
 * Isolated JavaScript execution for grading.
 *
 * The submission runs inside a Node worker thread with an empty environment, in a
 * fresh `vm` context built on a null-prototype global. No host object is ever
 * placed inside that context: `console` and the call helpers are created by a
 * bootstrap script inside the sandbox realm, and everything that crosses back to
 * the host is a JSON string parsed by the host's own JSON. That closes the classic
 * `fn.constructor('return process')()` escape, and even a full escape would find no
 * secrets because the worker's `process.env` is empty.
 *
 * Each run is bounded by a vm timeout (promise jobs drain inside it), a worker
 * heap cap, a hard wall-clock kill, and a process-wide limit on concurrent
 * workers so parallel submissions cannot exhaust memory.
 *
 * The `Grader` interface (see ./types) lets us later swap this for isolated-vm, a
 * container or a micro-VM without changing callers. It is not OS-level isolation;
 * that is the next hardening step.
 */
import { Worker } from 'node:worker_threads';
import type { CodingChallenge, GraderResult, TestResult } from './types';

// Worker source is a plain string so the bundler never rewrites its `require`
// calls. It reads its job from workerData and posts back a message. It must stay
// self-contained: no backticks and no template interpolation inside.
const WORKER_SRC = `
const { parentPort, workerData } = require('node:worker_threads');
const vm = require('node:vm');
const { source, entry, tests, timeoutMs } = workerData;

// Host-side comparison. It only ever sees plain data parsed by the host's own
// JSON.parse, never an object that came out of the sandbox realm.
function deepEqual(a, b){
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b);
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  var aArr = Array.isArray(a), bArr = Array.isArray(b);
  if (aArr !== bArr) return false;
  if (aArr) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
    return true;
  }
  var ak = Object.keys(a), bk = Object.keys(b);
  if (ak.length !== bk.length) return false;
  for (var j = 0; j < ak.length; j++) { if (!deepEqual(a[ak[j]], b[ak[j]])) return false; }
  return true;
}

function decode(s){
  if (typeof s !== 'string') return { error: 'sandbox returned an unreadable value' };
  try { return JSON.parse(s); } catch (e) { return { error: 'sandbox returned an unreadable value' }; }
}

// The context is a null-prototype object, so nothing reachable from inside it
// (this, globalThis, its constructor chain) leads back to the host realm.
// microtaskMode makes promise jobs drain inside each run's timeout.
var context = vm.createContext(Object.create(null), {
  codeGeneration: { strings: true, wasm: false },
  microtaskMode: 'afterEvaluate',
});

// Bootstrap runs before any student code. It captures the intrinsics it needs
// and installs two frozen entry points. Everything they hand back is a JSON
// string (a primitive), so no sandbox object ever crosses into the host.
var BOOTSTRAP = [
  '(function(g){',
  '  var stringify = JSON.stringify, parse = JSON.parse, Str = String, isArr = Array.isArray;',
  '  var logs = [];',
  '  function show(v){ if (typeof v === "string") return v; try { var s = stringify(v); return s === undefined ? Str(v) : s; } catch (e) { try { return Str(v); } catch (e2) { return "[unprintable]"; } } }',
  '  function message(e){ try { return (e && typeof e.message === "string") ? e.message : Str(e); } catch (x) { return "error"; } }',
  '  var con = { log: function(){ if (logs.length < 100) { var parts = []; for (var i = 0; i < arguments.length; i++) parts[parts.length] = show(arguments[i]); logs[logs.length] = parts.join(" "); } } };',
  '  con.error = con.log; con.warn = con.log; con.info = con.log;',
  '  g.console = con;',
  '  function freezeProp(name, fn){ Object.defineProperty(g, name, { value: fn, writable: false, configurable: false, enumerable: false }); }',
  '  freezeProp("__northDrain", function(){ return stringify(logs); });',
  '  freezeProp("__northCall", function(getFn, argsJson){',
  '    try {',
  '      var fn = getFn();',
  '      if (typeof fn !== "function") return stringify({ error: "entry function is not defined" });',
  '      var out = fn.apply(null, parse(argsJson));',
  '      var s;',
  '      try { s = stringify(out); } catch (e) { return stringify({ error: "return value is not serialisable: " + message(e) }); }',
  '      return s === undefined ? stringify({ undef: true }) : stringify({ value: parse(s) });',
  '    } catch (e) { return stringify({ error: message(e) }); }',
  '  });',
  '})(this);',
].join(String.fromCharCode(10));

function drainLogs(){
  try {
    var parsed = decode(vm.runInContext('__northDrain()', context, { timeout: timeoutMs }));
    return Array.isArray(parsed) ? parsed.filter(function(l){ return typeof l === 'string'; }).slice(0, 100) : [];
  } catch (e) { return []; }
}

function hostMessage(e){
  try { return (e && typeof e.message === 'string') ? e.message : 'runtime error'; } catch (x) { return 'runtime error'; }
}

vm.runInContext(BOOTSTRAP, context, { timeout: timeoutMs });

try {
  vm.runInContext(source, context, { timeout: timeoutMs, displayErrors: false });
} catch (e) {
  parentPort.postMessage({ ok: false, runtimeError: hostMessage(e), logs: drainLogs() });
  return;
}

var results = [];
for (var t = 0; t < tests.length; t++) {
  var tc = tests[t];
  var outcome;
  try {
    var call = '__northCall(function(){ return ' + entry + '; }, ' + JSON.stringify(JSON.stringify(tc.args)) + ');';
    outcome = decode(vm.runInContext(call, context, { timeout: timeoutMs }));
  } catch (e) {
    outcome = { error: hostMessage(e) };
  }
  if (!outcome || typeof outcome !== 'object' || outcome.error !== undefined) {
    var msg = outcome && typeof outcome.error === 'string' ? outcome.error : 'runtime error';
    results.push({ name: tc.name, pass: false, sample: !!tc.sample, error: msg });
    continue;
  }
  var received = outcome.undef ? undefined : outcome.value;
  var r = { name: tc.name, pass: deepEqual(received, tc.expected), sample: !!tc.sample };
  if (tc.sample) r.detail = { args: tc.args, expected: tc.expected, received: received === undefined ? null : received };
  results.push(r);
}
parentPort.postMessage({ ok: true, results: results, logs: drainLogs() });
`;

// Wrap so the worker body may use a top-level `return` to bail out early.
const WORKER_CODE = '(function(){' + WORKER_SRC + '})();';

type WorkerMessage =
  | { ok: true; results: TestResult[]; logs: string[] }
  | { ok: false; runtimeError: string; logs: string[] };

// Each worker reserves up to ~160 MB of heap. Cap how many run at once so a burst
// of submissions queues instead of exhausting server memory.
const MAX_CONCURRENT_WORKERS = 4;
let activeWorkers = 0;
const waiting: Array<() => void> = [];

async function acquireSlot(): Promise<() => void> {
  if (activeWorkers < MAX_CONCURRENT_WORKERS) {
    activeWorkers += 1;
  } else {
    // The releasing run hands its slot straight to us, so the count never dips.
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const next = waiting.shift();
    if (next) next();
    else activeWorkers -= 1;
  };
}

export async function runInSandbox(
  source: string,
  challenge: CodingChallenge
): Promise<GraderResult> {
  const release = await acquireSlot();
  try {
    return await runInWorker(source, challenge);
  } finally {
    release();
  }
}

function runInWorker(source: string, challenge: CodingChallenge): Promise<GraderResult> {
  const timeoutMs = challenge.timeoutMs ?? 2000;
  const tests = challenge.tests;
  const maxScore = 100;
  const fails = (): TestResult[] =>
    tests.map((t) => ({ name: t.name, pass: false, sample: !!t.sample }));

  return new Promise<GraderResult>((resolve) => {
    let settled = false;
    const fail = (runtimeError: string, timedOut = false): GraderResult => ({
      passed: false,
      passedCount: 0,
      total: tests.length,
      score: 0,
      maxScore,
      results: fails(),
      logs: [],
      runtimeError,
      timedOut,
    });
    const finish = (r: GraderResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      void worker.terminate();
      resolve(r);
    };

    let worker: Worker;
    try {
      worker = new Worker(WORKER_CODE, {
        eval: true,
        workerData: { source, entry: challenge.entry, tests, timeoutMs },
        resourceLimits: { maxOldGenerationSizeMb: 128, maxYoungGenerationSizeMb: 32 },
        // Do NOT inherit the parent's execArgv (Next/Turbopack inject loaders that
        // a bare eval worker cannot bootstrap and would crash on).
        execArgv: [],
        // An empty environment: even a full escape finds no secrets to read.
        env: {},
        stdout: true,
        stderr: true,
      });
    } catch (e) {
      resolve(fail(e instanceof Error ? e.message : 'failed to start sandbox'));
      return;
    }

    // Hard wall-clock backstop: kills any hang (including async) the vm timeout misses.
    const hardTimer = setTimeout(() => {
      finish({
        passed: false,
        passedCount: 0,
        total: tests.length,
        score: 0,
        maxScore,
        results: fails(),
        logs: [],
        timedOut: true,
        runtimeError: 'Execution exceeded the time limit (possible infinite loop).',
      });
    }, timeoutMs + 1500);

    worker.on('message', (msg: WorkerMessage) => {
      if (!msg.ok) {
        finish({
          passed: false,
          passedCount: 0,
          total: tests.length,
          score: 0,
          maxScore,
          results: fails(),
          logs: msg.logs ?? [],
          runtimeError: msg.runtimeError,
        });
        return;
      }
      const passedCount = msg.results.filter((r) => r.pass).length;
      finish({
        passed: passedCount === tests.length && tests.length > 0,
        passedCount,
        total: tests.length,
        score: tests.length ? Math.round((passedCount / tests.length) * maxScore) : 0,
        maxScore,
        results: msg.results,
        logs: msg.logs ?? [],
      });
    });

    worker.on('error', (err) => {
      finish(fail(err.message));
    });

    // If the worker exits before posting a result, treat it as a failed run
    // rather than hanging the request or crashing the server.
    worker.on('exit', () => {
      finish(fail('sandbox exited before returning a result'));
    });
  });
}
