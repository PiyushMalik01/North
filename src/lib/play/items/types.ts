/** Shapes of the authored practice items. Every `skill` is a SkillNode slug from the curriculum. */

export interface PredictVariant {
  /** A 5 to 12 line snippet that prints through console.log. */
  code: string;
  /** Exactly what Node prints, without the trailing newline. */
  output: string;
  /** The output plus three outputs from a specific misconception. The output is always first, so shuffle before showing. */
  options: [string, string, string, string];
}

export interface PredictItem {
  /** 'predict:<slug>' */
  key: string;
  skill: string;
  title: string;
  /** At least 3: the same idea with other numbers or strings, and a different output each. */
  variants: PredictVariant[];
  /** Each reveals a little more and never states the output. */
  hints: [string, string, string];
  /** Why, true for every variant. */
  explanation: string;
  /** Usable as the daily typed puzzle: every variant prints one short line of primitives. */
  oneShot: boolean;
}

export interface BugHuntItem {
  key: string;
  skill: string;
  title: string;
  /** The code, one entry per line. Exactly one line is buggy. */
  lines: string[];
  /** Zero-based index of the buggy line. */
  bugLine: number;
  explanation: string;
  /** The buggy line, corrected. */
  fixedLine: string;
}

export interface ParsonsItem {
  key: string;
  skill: string;
  title: string;
  prompt: string;
  /** A working function, in the right order. */
  lines: string[];
  /** A faulty twin of one real line: put in its place, the function gives a wrong result. */
  distractor: string;
  /** Index in `lines` of the real line the distractor imitates. */
  twin: number;
  /** Every order of the line indexes that works. The first is 0..n-1. */
  accepted: number[][];
  explanation: string;
}

export interface WaitForItItem {
  key: string;
  skill: string;
  /** Shared by the two look-alike items of a pair. */
  pair: string;
  code: string;
  /** Character index where the typing animation stops: the end of the line that decides it. */
  freezeAt: number;
  /** True when the code throws or silently gives a wrong result. */
  breaks: boolean;
  /** What the full code prints, or "<Name>: <message>" when it throws. */
  result: string;
  explanation: string;
}

export interface SwipeSortLine {
  key: string;
  /** One line, judged as a whole script by itself. */
  code: string;
  /** True when it parses, false for a syntax or early error. */
  valid: boolean;
  why: string;
}

export type Lane = 'sync' | 'microtask' | 'macrotask';

export interface EventLoopItem {
  key: string;
  skill: string;
  title: string;
  code: string;
  /** In source order, each with the lane it runs in. */
  calls: { label: string; lane: Lane }[];
  /** What the snippet prints, in order. */
  logOrder: string[];
  explanation: string;
}

export type BigO = 'O(n)' | 'O(n log n)' | 'O(n^2)';

export interface BigOItem {
  key: string;
  skill: string;
  title: string;
  /** A function that loops over `arr`. */
  code: string;
  answer: BigO;
  /** The indexes touched, step by step, for an array of 8 (one or two per step). */
  trace: number[][];
  explanation: string;
}

export interface RegexItem {
  key: string;
  skill: string;
  label: string;
  pattern: string;
  flags: string;
  /** 16 strings, half matching, with near misses. */
  strings: { text: string; match: boolean }[];
  explanation: string;
}

export interface DuetItem {
  key: string;
  skill: string;
  /** One-line task both versions solve. */
  task: string;
  /** At most 12 lines each. */
  a: string;
  b: string;
  /** The version a reviewer would merge. */
  merge: 'a' | 'b';
  /** Exactly one is the real reason: `reason` is its index here. */
  reasons: [string, string, string];
  reason: 0 | 1 | 2;
  explanation: string;
}

export interface StitchItem {
  key: string;
  skill: string;
  /** What Nor says, confidently wrong. */
  take: string;
  /** Four scripted replies; `correct` is the index of the one that corrects it properly. */
  replies: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  /** 2 to 3 points a typed correction must make. */
  rubric: string[];
  explanation: string;
}
