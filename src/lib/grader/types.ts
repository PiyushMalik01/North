/**
 * Types for the server-side code grader.
 *
 * The grader runs a student's submitted source against a set of test cases in an
 * isolated sandbox and returns an authoritative verdict. Everything here is
 * server-only: hidden test cases and expected outputs must never reach the client.
 */

export interface TestCase {
  /** Human-readable label, e.g. "empty array". */
  name: string;
  /** Positional arguments passed to the entry function. */
  args: unknown[];
  /** The value the entry function is expected to return. */
  expected: unknown;
  /**
   * When true, this case (and its expected value) may be shown to the student.
   * Hidden cases are graded but never revealed, so a student cannot hard-code
   * answers to the exact checks.
   */
  sample?: boolean;
}

export interface CodingChallenge {
  id: string;
  title: string;
  prompt: string;
  /** The function name the student must define, e.g. "sumArray". */
  entry: string;
  /** Starter code shown in the editor. */
  starter: string;
  /** All test cases (sample + hidden). Server-only. */
  tests: TestCase[];
  /** Per-run wall-clock limit in milliseconds. */
  timeoutMs?: number;
  /** Slug of the skill node this challenge belongs to. */
  skill: string;
  /** XP awarded on a full pass. */
  xp?: number;
}

export interface TestResult {
  name: string;
  pass: boolean;
  /** Whether this case is a sample (safe to reveal) or hidden. */
  sample: boolean;
  /** Present only for sample cases, so the student can debug. */
  detail?: { args: unknown[]; expected: unknown; received: unknown };
  /** Runtime error message for this case, if any. */
  error?: string;
}

export interface GraderResult {
  passed: boolean;
  passedCount: number;
  total: number;
  score: number;
  maxScore: number;
  results: TestResult[];
  /** console.log output captured during the run (sample-safe). */
  logs: string[];
  /** A compile/parse or top-level runtime error, if the submission never ran. */
  runtimeError?: string;
  /** True if the run was killed for exceeding the time limit. */
  timedOut?: boolean;
}

/**
 * The grader contract. The rest of the platform depends only on this interface,
 * so the sandbox backend (worker+vm today; isolated-vm, a container, or a managed
 * runner tomorrow) can be swapped without any change to callers.
 */
export interface Grader {
  grade(source: string, challenge: CodingChallenge): Promise<GraderResult>;
}
