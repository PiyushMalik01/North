/**
 * Isolated JavaScript execution for grading.
 *
 * The submission runs inside a Node worker thread, in a fresh `vm` context that is
 * given no Node globals (no require, process, fs, net, Buffer, timers). The worker
 * carries no network or filesystem handles, is capped with resourceLimits, and is
 * force-terminated if it runs past the wall-clock budget. A per-call vm timeout
 * interrupts synchronous infinite loops.
 *
 * This is a real server-side isolation boundary and a deliberate foundation: the
 * `Grader` interface (see ./types) lets us later swap this for isolated-vm, a
 * container, a micro-VM (Firecracker) or a managed runner without changing callers.
 * It is not OS-level isolation against a determined attacker; that hardening is the
 * next step on top of this foundation.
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

const logs = [];
function stringify(v){ if (typeof v === 'string') return v; try { return JSON.stringify(v); } catch (e) { return String(v); } }
function safeClone(v){ try { return JSON.parse(JSON.stringify(v)); } catch (e) { return String(v); } }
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

var sandbox = { console: { log: function(){ if (logs.length < 100) { logs.push(Array.prototype.slice.call(arguments).map(stringify).join(' ')); } } } };
var context = vm.createContext(sandbox);

try {
  vm.runInContext(source, context, { timeout: timeoutMs, displayErrors: true });
} catch (e) {
  parentPort.postMessage({ ok: false, runtimeError: (e && e.message) ? e.message : String(e), logs: logs });
  return;
}

var results = [];
for (var t = 0; t < tests.length; t++) {
  var tc = tests[t];
  try {
    var call = '(' + entry + ').apply(null, ' + JSON.stringify(tc.args) + ');';
    var received = vm.runInContext(call, context, { timeout: timeoutMs });
    var pass = deepEqual(received, tc.expected);
    var r = { name: tc.name, pass: pass, sample: !!tc.sample };
    if (tc.sample) r.detail = { args: tc.args, expected: tc.expected, received: safeClone(received) };
    results.push(r);
  } catch (e) {
    results.push({ name: tc.name, pass: false, sample: !!tc.sample, error: (e && e.message) ? e.message : String(e) });
  }
}
parentPort.postMessage({ ok: true, results: results, logs: logs });
`;

// Wrap so the worker body may use a top-level `return` to bail out early.
const WORKER_CODE = '(function(){' + WORKER_SRC + '})();';

type WorkerMessage =
  | { ok: true; results: TestResult[]; logs: string[] }
  | { ok: false; runtimeError: string; logs: string[] };

export function runInSandbox(source: string, challenge: CodingChallenge): Promise<GraderResult> {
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
