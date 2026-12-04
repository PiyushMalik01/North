/**
 * Runs against a real Piston runner. `npm run test:runner` with `PISTON_URL` set
 * (start one with `npm run runner:up`); skipped when it is not.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { pistonGrader, runOnce } from './piston';
import { LANGUAGES, LANGUAGE_IDS, type Language } from './languages';
import { CHALLENGES } from './testbank';
import type { CodingChallenge } from './types';
import reference from './bank-extra.reference.json';

/** Whole solved programs for the added challenges, by id and language. Test-only. */
const REFERENCE = reference as Record<string, Partial<Record<Language, string>>>;

/** The body that replaces each starter's comment (and its stub line), per language. */
const SOLUTIONS: Record<string, Record<Language, string>> = {
  'sum-array': {
    javascript: '  return nums.reduce((a, b) => a + b, 0);\n',
    python: '    return sum(nums)\n',
    java: '        long t = 0;\n        for (int x : nums) t += x;\n        return t;\n',
    c: '    long long t = 0;\n    for (int i = 0; i < n; i++) t += nums[i];\n    return t;\n',
    cpp: '    long long t = 0;\n    for (int x : nums) t += x;\n    return t;\n',
  },
  'reverse-string': {
    javascript: "  return [...s].reverse().join('');\n",
    python: '    return s[::-1]\n',
    java: '        return new StringBuilder(s).reverse().toString();\n',
    c: "    int n = (int)strlen(s);\n    for (int i = 0; i < n; i++) out[i] = s[n - 1 - i];\n    out[n] = '\\0';\n",
    cpp: '    return std::string(s.rbegin(), s.rend());\n',
  },
  'count-vowels': {
    javascript: '  return (s.match(/[aeiou]/gi) || []).length;\n',
    python: "    return sum(c in 'aeiouAEIOU' for c in s)\n",
    java: '        int n = 0;\n        for (char c : s.toCharArray()) if ("aeiouAEIOU".indexOf(c) >= 0) n++;\n        return n;\n',
    c: '    int n = 0;\n    for (; *s; s++) if (strchr("aeiouAEIOU", *s)) n++;\n    return n;\n',
    cpp: '    int n = 0;\n    for (char c : s) if (std::string("aeiouAEIOU").find(c) != std::string::npos) n++;\n    return n;\n',
  },
};

/** The starter's one comment line, plus the stub line under it when there is one. */
const STUB = /^ *(?:\/\/|#) (?:return|write) .*\n(?: *(?:pass|return [^\n]*;|out\[0\][^\n]*;)\n)?/m;

const solve = (challenge: CodingChallenge, language: Language) =>
  challenge.starters[language]!.replace(STUB, SOLUTIONS[challenge.id][language]);

const single = (expected: string, timeoutMs = 3000): CodingChallenge => ({
  id: 'probe',
  title: 'probe',
  prompt: '',
  skill: 'js-modern',
  starters: {},
  timeoutMs,
  tests: [{ name: 'only', stdin: '', expected, sample: true }],
});

// In CI a missing runner must fail the job, not skip every test.
if (process.env.CI && !process.env.PISTON_URL) throw new Error('PISTON_URL is not set');

describe.skipIf(!process.env.PISTON_URL)('the Piston runner', () => {
  // Java compiles inside the 3 s run limit, and the first compile on a cold runner
  // (cold JVM, cold disk cache) can take most of it. Warm it up, so the first real
  // Java test measures the code and not the start-up. The limit itself is unchanged.
  beforeAll(async () => {
    const hello =
      'public class Main { public static void main(String[] a) { System.out.println("ok"); } }';
    // Each try that hits the limit still leaves the JVM and its files cached for the next.
    // An error here is swallowed: if Java never warms up, only the Java tests fail.
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const r = await pistonGrader.grade(hello, 'java', single('ok'));
        if (r.passed) return;
      } catch {
        // try again
      }
    }
  }, 60_000);

  for (const challenge of CHALLENGES.filter((c) => SOLUTIONS[c.id])) {
    for (const language of LANGUAGE_IDS) {
      // Java compiles inside the 3 s run limit, so a busy machine can starve it: it gets a retry.
      it(
        `solves ${challenge.id} in ${LANGUAGES[language].label}`,
        { retry: language === 'java' ? 2 : 0 },
        async () => {
          const r = await pistonGrader.grade(solve(challenge, language), language, challenge);
          expect(r.compileError).toBeUndefined();
          expect(r).toMatchObject({ passed: true, passedCount: 5, score: 100 });
        }
      );
    }
  }

  // The challenges added for more skills carry whole reference programs, checked here in every language they offer.
  for (const challenge of CHALLENGES.filter((c) => REFERENCE[c.id])) {
    for (const language of Object.keys(challenge.starters) as Language[]) {
      it(
        `solves ${challenge.id} in ${LANGUAGES[language].label}`,
        { retry: language === 'java' ? 2 : 0 },
        async () => {
          const r = await pistonGrader.grade(
            REFERENCE[challenge.id][language]!,
            language,
            challenge
          );
          expect(r.compileError).toBeUndefined();
          expect(r).toMatchObject({
            passed: true,
            passedCount: challenge.tests.length,
            score: 100,
          });
        }
      );
      it(`does not pass ${challenge.id}'s ${LANGUAGES[language].label} starter as given`, async () => {
        const r = await pistonGrader.grade(challenge.starters[language]!, language, challenge);
        expect(r.passed).toBe(false);
      });
    }
  }

  it('runs a playground program once with its own input', async () => {
    expect(await runOnce('print(input()[::-1])', 'python', 'abc\n')).toMatchObject({
      status: 'ok',
      stdout: 'cba\n',
    });
    expect(await runOnce('int main( {', 'c', '')).toMatchObject({ status: 'compile-error' });
    expect(await runOnce('while True: pass', 'python', '')).toMatchObject({ status: 'time-limit' });
    expect(await runOnce('raise SystemExit(3)', 'python', '')).toMatchObject({
      status: 'runtime-error',
      exitCode: 3,
    });
  }, 30_000);

  it('fails a wrong answer', async () => {
    const challenge = CHALLENGES[0];
    const source = challenge.starters.python!.replace(STUB, '    return 0\n');
    const r = await pistonGrader.grade(source, 'python', challenge);
    expect(r.passed).toBe(false);
    expect(r.results.find((t) => t.name === 'basic')).toMatchObject({
      pass: false,
      failure: 'wrong-answer',
      detail: { received: '0\n', expected: '10' },
    });
  });

  it('ends an infinite loop as a time limit, within the limit', async () => {
    const started = Date.now();
    const r = await pistonGrader.grade('while True:\n    pass\n', 'python', single('x', 1000));
    expect(r.results[0]).toMatchObject({ pass: false, failure: 'time-limit' });
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it('reports a compile error once', async () => {
    const r = await pistonGrader.grade('int main( {', 'c', CHALLENGES[0]);
    expect(r.passed).toBe(false);
    expect(r.compileError).toMatch(/error/i);
    expect(r.results).toEqual([]);
  });

  it('reports a Java compile error once', async () => {
    const r = await pistonGrader.grade('public class Main { int x = ; }', 'java', CHALLENGES[0]);
    expect(r.compileError).toMatch(/error/i);
    expect(r.results).toEqual([]);
  });

  it('reports a runtime error', async () => {
    const r = await pistonGrader.grade('raise SystemExit(3)\n', 'python', single('x'));
    expect(r.results[0]).toMatchObject({ pass: false, failure: 'runtime-error' });
  });

  it('gives a program no network connection', async () => {
    const source = [
      'import socket',
      'try:',
      '    socket.create_connection(("1.1.1.1", 80), timeout=2).close()',
      '    print("connected")',
      'except OSError:',
      '    print("blocked")',
    ].join('\n');
    const r = await pistonGrader.grade(source, 'python', single('blocked'));
    expect(r.passed).toBe(true);
  });

  it('does not hang on a huge output', async () => {
    const started = Date.now();
    const r = await pistonGrader.grade(
      'while True:\n    print("x" * 1000)\n',
      'python',
      single('x')
    );
    expect(r.results[0]).toMatchObject({ pass: false, failure: 'runtime-error' });
    expect(Date.now() - started).toBeLessThan(8000);
  });
});
