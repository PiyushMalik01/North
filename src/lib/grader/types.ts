/**
 * Types for the server-side code grader.
 *
 * Submitted code runs in the Piston runner, never in this process. Every
 * language shares one contract: standard input in, standard output out. The
 * runner never sees `expected`; the server compares. Everything here is
 * server-only: hidden test cases and expected outputs must never reach the client.
 */
import type { Language } from './languages';

export interface TestCase {
  /** Human-readable label, e.g. "empty array". */
  name: string;
  /** Text written to the program's standard input. */
  stdin: string;
  /** The exact standard output a correct program prints. */
  expected: string;
  /**
   * When true, this case (input, expected output and the learner's output) may be
   * shown to the student. Hidden cases are graded but never revealed, so a
   * student cannot hard-code answers to the exact checks.
   */
  sample?: boolean;
}

export interface CodingChallenge {
  id: string;
  title: string;
  /** Language-neutral, and states the input and output format. */
  prompt: string;
  /**
   * A complete program per language: its `main` reads the input, calls the one
   * function the learner fills in, and prints the result. A challenge is offered
   * in exactly the languages listed here.
   */
  starters: Partial<Record<Language, string>>;
  /** All test cases (sample + hidden). Server-only. */
  tests: TestCase[];
  /** Per-run wall-clock limit in milliseconds. */
  timeoutMs?: number;
  /** Slug of the skill node this challenge belongs to. */
  skill: string;
  /** Slug of the tree that skill is in. Defaults to the primary (web development) tree. */
  tree?: string;
  /** XP awarded on a full pass. */
  xp?: number;
}

/** Why a test did not pass. Hidden tests report only this. */
export type Failure = 'wrong-answer' | 'time-limit' | 'runtime-error';

export interface TestResult {
  name: string;
  pass: boolean;
  /** Whether this case is a sample (safe to reveal) or hidden. */
  sample: boolean;
  /** Set when `pass` is false. */
  failure?: Failure;
  /** Present only for sample cases, so the student can debug. */
  detail?: { stdin: string; expected: string; received: string; stderr: string };
}

export interface GraderResult {
  passed: boolean;
  passedCount: number;
  total: number;
  score: number;
  maxScore: number;
  results: TestResult[];
  /** The compiler's message when the submission did not compile. */
  compileError?: string;
}

/** The runner could not give a verdict: unreachable, timed out, or answered an error. */
export class RunnerError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'RunnerError';
  }
}

/**
 * The grader contract. The rest of the platform depends only on this interface,
 * so the runner behind it can be swapped without any change to callers.
 * Throws `RunnerError` when the runner itself fails, which is not a verdict.
 */
export interface Grader {
  grade(source: string, language: Language, challenge: CodingChallenge): Promise<GraderResult>;
}
