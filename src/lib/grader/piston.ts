/**
 * Grader backed by Piston, an open-source code runner that runs as its own
 * container. Submitted code never executes in this process.
 *
 * One Piston call per test. The first test runs alone so a compile error (or a
 * runner that is down) stops the run after one call; the rest run concurrently.
 */
import { LANGUAGES, type Language } from './languages';
import {
  RunnerError,
  type CodingChallenge,
  type Failure,
  type Grader,
  type GraderResult,
  type TestCase,
  type TestResult,
} from './types';

const COMPILE_TIMEOUT_MS = 10_000;
/** Piston refuses a run timeout above its own configured limit (3000 by default). */
const DEFAULT_RUN_TIMEOUT_MS = 3_000;
/** JVM and compiler start-up fit well inside this. */
const RUN_MEMORY_BYTES = 256 * 1024 * 1024;
/** Slack on top of the job's own limits for queueing and the HTTP round trip. */
const HTTP_SLACK_MS = 10_000;
/** Longest piece of learner-visible output, compiler message or stderr we return. */
const MAX_TEXT = 2_000;
/** Bounds the compiler like the program, so a submission cannot make it eat the runner's memory. */
const COMPILE_MEMORY_BYTES = 512 * 1024 * 1024;
const MAX_SCORE = 100;
/** Java runs in source-launcher mode, so Piston reports its compile errors as a failed run, not a compile stage. */
const JAVA_COMPILE_FAILED = 'error: compilation failed';

interface Stage {
  stdout: string;
  stderr: string;
  code: number | null;
  /** Null on a normal exit. Piston sets short codes: TO (time limit), RE, OL, ... */
  status?: string | null;
}

interface Execution {
  run: Stage;
  compile?: Stage;
}

const cut = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n...` : text);

/** Ignores `\r`, trailing spaces on each line and trailing blank lines. Nothing else. */
export function normalize(output: string): string {
  return output
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/ +$/, ''))
    .join('\n')
    .replace(/\n+$/, '');
}

async function execute(
  source: string,
  language: Language,
  stdin: string,
  runTimeoutMs: number
): Promise<Execution> {
  const lang = LANGUAGES[language];
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.PISTON_TOKEN) headers.Authorization = `Bearer ${process.env.PISTON_TOKEN}`;

  let res: Response;
  try {
    res = await fetch(`${(process.env.PISTON_URL ?? '').replace(/\/$/, '')}/api/v2/execute`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(COMPILE_TIMEOUT_MS + runTimeoutMs + HTTP_SLACK_MS),
      body: JSON.stringify({
        language: lang.runtime,
        version: lang.version,
        files: [{ name: lang.file, content: source }],
        stdin,
        compile_timeout: COMPILE_TIMEOUT_MS,
        compile_memory_limit: COMPILE_MEMORY_BYTES,
        run_timeout: runTimeoutMs,
        run_memory_limit: RUN_MEMORY_BYTES,
      }),
    });
  } catch (err) {
    throw new RunnerError('The runner is unreachable', { cause: err });
  }
  if (!res.ok) throw new RunnerError(`The runner answered ${res.status}`);

  let body: Execution;
  try {
    body = (await res.json()) as Execution;
  } catch (err) {
    throw new RunnerError('The runner sent an unreadable answer', { cause: err });
  }
  const wellFormed = (s: Stage | undefined) =>
    typeof s?.stdout === 'string' && typeof s.stderr === 'string';
  if (!wellFormed(body?.run) || (body.compile !== undefined && !wellFormed(body.compile))) {
    throw new RunnerError('The runner sent an odd answer');
  }
  return body;
}

function failureOf(run: Stage): Failure {
  return run.status === 'TO' ? 'time-limit' : 'runtime-error';
}

/** Runs one test. `compileError` is set when the submission did not compile. */
async function runTest(
  source: string,
  language: Language,
  test: TestCase,
  timeoutMs: number
): Promise<{ result: TestResult; compileError?: string }> {
  const { run, compile } = await execute(source, language, test.stdin, timeoutMs);
  const sample = Boolean(test.sample);
  const base = { name: test.name, sample };

  // A compile stage fails on a non-zero exit or an abnormal end (such as its time limit).
  const compileFailed = Boolean(compile && (compile.code !== 0 || compile.status));
  const javaLaunchFailed =
    !compile && language === 'java' && run.code !== 0 && run.stderr.includes(JAVA_COMPILE_FAILED);
  if (compileFailed || javaLaunchFailed) {
    // Run output is only shown for sample tests; a real compile stage's text is always safe.
    const text = compile
      ? compile.stderr || compile.stdout || (compile.status ? 'Compilation timed out.' : '')
      : sample
        ? run.stderr
        : '';
    return {
      result: { ...base, pass: false, failure: 'runtime-error' },
      compileError: cut(text || 'Compilation failed.'),
    };
  }

  const failed = run.status != null || run.code !== 0;
  const pass = !failed && normalize(run.stdout) === normalize(test.expected);
  const result: TestResult = { ...base, pass };
  if (!pass) result.failure = failed ? failureOf(run) : 'wrong-answer';
  if (sample) {
    result.detail = {
      stdin: test.stdin,
      expected: test.expected,
      received: cut(run.stdout),
      stderr: cut(run.stderr),
    };
  }
  return { result };
}

export const pistonGrader: Grader = {
  async grade(source, language, challenge: CodingChallenge): Promise<GraderResult> {
    const timeoutMs = Math.min(
      challenge.timeoutMs ?? DEFAULT_RUN_TIMEOUT_MS,
      DEFAULT_RUN_TIMEOUT_MS
    );
    const total = challenge.tests.length;
    const [first, ...rest] = challenge.tests;
    const head = await runTest(source, language, first, timeoutMs);
    if (head.compileError !== undefined) {
      return {
        passed: false,
        passedCount: 0,
        total,
        score: 0,
        maxScore: MAX_SCORE,
        results: [],
        compileError: head.compileError,
      };
    }
    const tail = await Promise.all(rest.map((t) => runTest(source, language, t, timeoutMs)));
    // A hidden test's name is never sent to the client; number them instead.
    let hidden = 0;
    const results = [head, ...tail].map(({ result }) =>
      result.sample ? result : { ...result, name: `Hidden test ${++hidden}` }
    );
    const passedCount = results.filter((r) => r.pass).length;
    return {
      passed: passedCount === total,
      passedCount,
      total,
      score: Math.round((passedCount / total) * MAX_SCORE),
      maxScore: MAX_SCORE,
      results,
    };
  },
};

/** One free run with the learner's own input, for the playground. Nothing is compared or scored. */
export interface FreeRun {
  status: 'ok' | 'compile-error' | 'time-limit' | 'runtime-error';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  /** Compiler output, when the program did not compile. */
  compileOutput?: string;
}

export async function runOnce(source: string, language: Language, stdin: string): Promise<FreeRun> {
  const { run, compile } = await execute(source, language, stdin, DEFAULT_RUN_TIMEOUT_MS);
  const compileFailed = Boolean(compile && (compile.code !== 0 || compile.status));
  const javaLaunchFailed =
    !compile && language === 'java' && run.code !== 0 && run.stderr.includes(JAVA_COMPILE_FAILED);
  if (compileFailed || javaLaunchFailed) {
    const text = compile
      ? compile.stderr || compile.stdout || (compile.status ? 'Compilation timed out.' : '')
      : run.stderr;
    return {
      status: 'compile-error',
      stdout: '',
      stderr: '',
      exitCode: null,
      compileOutput: cut(text || 'Compilation failed.'),
    };
  }
  const failed = run.status != null || run.code !== 0;
  return {
    status: !failed ? 'ok' : run.status === 'TO' ? 'time-limit' : 'runtime-error',
    stdout: cut(run.stdout),
    stderr: cut(run.stderr),
    exitCode: run.code,
  };
}
