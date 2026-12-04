import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalize, pistonGrader } from './piston';
import { LANGUAGES } from './languages';
import { getChallengePublic, listChallengesPublic } from './index';
import { CHALLENGES, findChallenge } from './testbank';
import { RunnerError, type CodingChallenge } from './types';

const challenge: CodingChallenge = {
  id: 'test-double',
  title: 'Double',
  prompt: 'double it',
  skill: 'js-modern',
  starters: { python: '' },
  tests: [
    { name: 'two', stdin: '2\n', expected: '4', sample: true },
    { name: 'three', stdin: '3\n', expected: '6' },
    { name: 'four', stdin: '4\n', expected: '8' },
  ],
};

interface Stage {
  stdout?: string;
  stderr?: string;
  code?: number | null;
  status?: string | null;
}
const stage = (s: Stage = {}) => ({ stdout: '', stderr: '', code: 0, status: null, ...s });
const reply = (run: Stage, compile?: Stage) =>
  new Response(JSON.stringify({ run: stage(run), ...(compile ? { compile: stage(compile) } : {}) }));

/** Stubs the runner: `answer` gets the test's stdin and returns the response. */
function stubRunner(answer: (stdin: string) => Response | Promise<Response>) {
  const fn = vi.fn(async (_url: string, init: RequestInit) =>
    answer((JSON.parse(String(init.body)) as { stdin: string }).stdin)
  );
  vi.stubGlobal('fetch', fn);
  return fn;
}

const double = (stdin: string) => reply({ stdout: `${Number(stdin) * 2}\n` });

describe('pistonGrader', () => {
  beforeEach(() => {
    vi.stubEnv('PISTON_URL', 'http://runner.test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('passes when every test prints the expected output', async () => {
    stubRunner(double);
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r).toMatchObject({ passed: true, passedCount: 3, total: 3, score: 100 });
  });

  it('never sends the expected output to the runner', async () => {
    const fn = stubRunner(double);
    await pistonGrader.grade('src', 'python', challenge);
    for (const [, init] of fn.mock.calls) expect(String(init.body)).not.toContain('"expected"');
  });

  it('fails a wrong answer and scores it in proportion', async () => {
    stubRunner((stdin) => reply({ stdout: stdin === '3\n' ? '7\n' : `${Number(stdin) * 2}\n` }));
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r.passed).toBe(false);
    expect(r.passedCount).toBe(2);
    expect(r.score).toBe(67);
    expect(r.results[1]).toMatchObject({ pass: false, failure: 'wrong-answer' });
  });

  it('stops after one call on a compile error', async () => {
    const fn = stubRunner(() => reply({}, { code: 1, stderr: 'Main.java:1: error: oops' }));
    const r = await pistonGrader.grade('src', 'java', challenge);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(r).toMatchObject({ passed: false, passedCount: 0, total: 3, compileError: 'Main.java:1: error: oops' });
    expect(r.results).toEqual([]);
  });

  it('treats a failed Java source launch as a compile error', async () => {
    const fn = stubRunner(() =>
      reply({ code: 1, status: 'RE', stderr: 'Main.java:1: error: oops\nerror: compilation failed\n' })
    );
    const r = await pistonGrader.grade('src', 'java', challenge);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(r.compileError).toContain('oops');
    expect(r.results).toEqual([]);
  });

  it('reports a compile stage that hit its time limit once', async () => {
    const fn = stubRunner(() => reply({}, { code: null, status: 'TO' }));
    const r = await pistonGrader.grade('src', 'c', challenge);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(r.compileError).toBe('Compilation timed out.');
  });

  it('only reads the Java marker for Java', async () => {
    const marker = 'error: compilation failed\n';
    stubRunner((stdin) => reply({ stdout: `${Number(stdin) * 2}\n`, stderr: marker }));
    const py = await pistonGrader.grade('src', 'python', challenge);
    expect(py.passed).toBe(true);
    const java = await pistonGrader.grade('src', 'java', challenge);
    expect(java.compileError).toBeUndefined();
    expect(java.passed).toBe(true);
  });

  it('shows run output as a compile error only for a sample test', async () => {
    stubRunner(() => reply({ code: 1, status: 'RE', stderr: 'SECRET\nerror: compilation failed\n' }));
    const hiddenFirst = { ...challenge, tests: [{ ...challenge.tests[1] }] };
    const r = await pistonGrader.grade('src', 'java', hiddenFirst);
    expect(r.compileError).toBe('Compilation failed.');
  });

  it.each([
    ['run', { run: { stdout: '' } }],
    ['compile', { run: stage(), compile: { stderr: '' } }],
  ])('throws RunnerError on a malformed %s stage', async (_name, answer) => {
    stubRunner(() => new Response(JSON.stringify(answer)));
    await expect(pistonGrader.grade('src', 'c', challenge)).rejects.toBeInstanceOf(RunnerError);
  });

  it('numbers hidden tests instead of naming them', async () => {
    stubRunner(double);
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r.results.map((t) => t.name)).toEqual(['two', 'Hidden test 1', 'Hidden test 2']);
  });

  it('cuts a long compile error',async () => {
    stubRunner(() => reply({}, { code: 1, stderr: 'e'.repeat(50_000) }));
    const r = await pistonGrader.grade('src', 'c', challenge);
    expect(r.compileError!.length).toBeLessThan(2_100);
  });

  it('reports a time limit', async () => {
    stubRunner(() => reply({ code: null, status: 'TO' }));
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r.results.every((t) => t.failure === 'time-limit')).toBe(true);
  });

  it('reports a runtime error, including an output limit', async () => {
    stubRunner((stdin) =>
      stdin === '4\n' ? reply({ code: null, status: 'OL' }) : reply({ code: 1, status: 'RE', stdout: '4\n' })
    );
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r.results.every((t) => t.failure === 'runtime-error' && !t.pass)).toBe(true);
  });

  it('throws RunnerError when the runner is unreachable', async () => {
    stubRunner(() => Promise.reject(new TypeError('fetch failed')));
    await expect(pistonGrader.grade('src', 'python', challenge)).rejects.toBeInstanceOf(RunnerError);
  });

  it('throws RunnerError on a non-2xx answer', async () => {
    stubRunner(() => new Response('nope', { status: 502 }));
    await expect(pistonGrader.grade('src', 'python', challenge)).rejects.toBeInstanceOf(RunnerError);
  });

  it('sends the bearer token when one is set', async () => {
    vi.stubEnv('PISTON_TOKEN', 's3cret');
    const fn = stubRunner(double);
    await pistonGrader.grade('src', 'python', challenge);
    expect((fn.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe('Bearer s3cret');
  });

  it('gives detail for sample tests only, and nothing from hidden ones', async () => {
    stubRunner(() => reply({ stdout: 'HIDDEN-OUT\n', stderr: 'HIDDEN-ERR' }));
    const r = await pistonGrader.grade('src', 'python', challenge);
    expect(r.results[0].detail).toEqual({
      stdin: '2\n',
      expected: '4',
      received: 'HIDDEN-OUT\n',
      stderr: 'HIDDEN-ERR',
    });
    const hidden = JSON.stringify(r.results.slice(1));
    for (const secret of ['HIDDEN', 'detail', '"6"', '"8"', '3\\n']) expect(hidden).not.toContain(secret);
  });
});

describe('normalize', () => {
  it('ignores carriage returns, trailing spaces and trailing blank lines', () => {
    expect(normalize('a  \r\nb \r\n\r\n\n')).toBe('a\nb');
  });

  it('keeps everything else', () => {
    expect(normalize(' a\n\nb')).toBe(' a\n\nb');
    expect(normalize('A')).not.toBe(normalize('a'));
  });
});

describe('the language table and the test bank', () => {
  it('offers every challenge only in languages in the table, and always in JavaScript and Python', () => {
    for (const c of CHALLENGES) {
      for (const l of Object.keys(c.starters)) expect(Object.keys(LANGUAGES)).toContain(l);
      expect(c.starters.javascript).toBeDefined();
      expect(c.starters.python).toBeDefined();
    }
  });

  it('keeps every challenge gradeable', () => {
    for (const c of CHALLENGES) {
      expect(c.tests.length).toBeGreaterThanOrEqual(5);
      expect(c.tests.filter((t) => t.sample)).toHaveLength(2);
    }
  });

  it('gives every challenge a unique id, and a skill in a known tree', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    for (const c of CHALLENGES) {
      expect(['web-development', 'python-data-science']).toContain(c.tree ?? 'web-development');
    }
  });

  it('makes the first test of every challenge a sample', () => {
    for (const c of CHALLENGES) expect(c.tests[0].sample).toBe(true);
  });

  it('puts the Java entry point in a class called Main', () => {
    for (const c of CHALLENGES) if (c.starters.java) expect(c.starters.java).toContain('public class Main');
  });

  it('never reveals a hidden test to the client', () => {
    expect(getChallengePublic('nope')).toBeNull();
    for (const pub of listChallengesPublic()) {
      const full = findChallenge(pub.id)!;
      const hidden = full.tests.filter((t) => !t.sample);
      expect(pub.hiddenTestCount).toBe(hidden.length);
      const json = JSON.stringify(pub);
      for (const t of hidden) expect(json).not.toContain(JSON.stringify(t.stdin));
    }
  });
});
