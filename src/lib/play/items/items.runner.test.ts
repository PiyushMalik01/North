/**
 * Runs every authored snippet on a real Piston runner, so no stored output is written from memory.
 * `npm run test:runner` with `PISTON_URL` set; skipped when it is not.
 */
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '@/lib/grader/languages';
import { BUG_HUNT_ITEMS } from './bughunt';
import { EVENT_LOOP_ITEMS } from './eventloop';
import { PARSONS_ITEMS } from './parsons';
import { PREDICT_ITEMS } from './predict';
import { SWIPE_LINES } from './swipe';
import { WAIT_FOR_IT_ITEMS } from './waitforit';

if (process.env.CI && !process.env.PISTON_URL) throw new Error('PISTON_URL is not set');

const lang = LANGUAGES.javascript;

interface Run {
  stdout: string;
  stderr: string;
  /** Piston's short code for an abnormal end: TO is the time limit. */
  status?: string | null;
}

/** Runs one program on the runner. A program that hit the time limit is run again, as a busy machine can starve it. */
async function run(source: string, attempt = 1): Promise<Run> {
  const res = await fetch(`${(process.env.PISTON_URL ?? '').replace(/\/$/, '')}/api/v2/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: lang.runtime,
      version: lang.version,
      files: [{ name: lang.file, content: source }],
      run_timeout: 3000,
      run_memory_limit: 256 * 1024 * 1024,
    }),
  });
  if (!res.ok) throw new Error(`The runner answered ${res.status}`);
  const body = (await res.json()) as { run: Run };
  return body.run.status === 'TO' && attempt < 3 ? run(source, attempt + 1) : body.run;
}

/** The program's output without the final newline. */
const out = async (source: string) => (await run(source)).stdout.replace(/\r?\n$/, '');

/** Runs the jobs a few at a time so the runner is not flooded. */
async function pool<T, R>(items: T[], work: (item: T) => Promise<R>, size = 4): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await work(items[i]);
      }
    })
  );
  return results;
}

describe.skipIf(!process.env.PISTON_URL)('authored items on the runner', () => {
  it('predict variants print exactly their stored output', async () => {
    const jobs = PREDICT_ITEMS.flatMap((item) => item.variants.map((v, i) => ({ id: `${item.key}#${i}`, v })));
    const got = await pool(jobs, async ({ id, v }) => ({ id, expected: v.output, actual: await out(v.code) }));
    expect(got.filter((g) => g.actual !== g.expected)).toEqual([]);
  });

  it('wait-for-it items print their result or throw it', async () => {
    const got = await pool(WAIT_FOR_IT_ITEMS, async (i) => ({
      key: i.key,
      expected: i.result,
      actual: await out(
        `try { eval(${JSON.stringify(i.code)}); } catch (e) { console.log(e.name + ': ' + e.message); }`
      ),
    }));
    expect(got.filter((g) => g.actual !== g.expected)).toEqual([]);
  });

  it('event loop snippets print their log order', async () => {
    const got = await pool(EVENT_LOOP_ITEMS, async (i) => ({
      key: i.key,
      expected: i.logOrder,
      actual: (await out(i.code)).split('\n'),
    }));
    expect(got.filter((g) => g.actual.join('|') !== g.expected.join('|'))).toEqual([]);
  });

  it('swipe lines parse the way they are marked', async () => {
    const codes = JSON.stringify(SWIPE_LINES.map((l) => l.code));
    const actual = await out(
      `const vm = require('vm');
console.log(${codes}.map((c) => { try { new vm.Script(c); return '1'; } catch { return '0'; } }).join(''));`
    );
    expect(actual).toBe(SWIPE_LINES.map((l) => (l.valid ? '1' : '0')).join(''));
  });

  /** Runs `call` after the code and prints its value, a rejection or the error name. */
  const callAfter = (code: string, call: string) =>
    out(
      `${code}
Promise.resolve().then(() => ${call}).then((v) => console.log(String(v)), (e) => console.log(e.name));`
    );

  /** What each bug hunt function gives for a call, with the bug and with the fix. */
  const BUG_CALLS: Record<string, [call: string, buggy: string, fixed: string]> = {
    'bug:off-by-one': ['sum([1, 2, 3])', 'NaN', '6'],
    'bug:uninitialised-total': ['average([1, 2, 3])', 'NaN', '2'],
    'bug:assign-in-condition': ['grade(40)', 'perfect', 'keep going'],
    'bug:arrow-no-return': ["shout(['a', 'b']).join('|')", '|', 'A|B'],
    'bug:mutated-argument': ["(() => { const p = [1, 2]; doubleAll(p); return p.join(','); })()", '2,4', '1,2'],
    'bug:missing-await': ['loadAll([1, 2], async (id) => id * 10).then((r) => JSON.stringify(r))', '[{},{}]', '[10,20]'],
    'bug:wrong-comparator': ["cheapestThree([5, 1, 9, 3, 7]).join(',')", '9,7,5', '1,3,5'],
    'bug:shadowed-counter': ['passCount([30, 50, 70], 40)', 'ReferenceError', '2'],
    'bug:indexof-truthy': ["hasTag(['js', 'css'], 'js')", 'false', 'true'],
    'bug:max-of-negatives': ['largest([-5, -2, -9])', '0', '-2'],
    'bug:var-in-closure-loop': ["makeAdders([1, 2, 3]).map((f) => f(10)).join(',')", 'NaN,NaN,NaN', '11,12,13'],
    'bug:and-for-or': ["isWeekend('Sun')", 'false', 'true'],
    'bug:splice-peek': ["(() => { const q = ['Asha', 'Ben', 'Chitra']; const s = peekTwo(q); return s + '|' + q.length; })()", 'Next: Asha, Ben|1', 'Next: Asha, Ben|3'],
    'bug:map-for-filter': ["passedMarks([35, 60, 40]).join(',')", 'false,true,true', '60,40'],
    'bug:reduce-no-initial': ['sumOfSquares([2, 3])', '11', '13'],
    'bug:loose-equals-empty': ['isEmptyText(0)', 'true', 'false'],
    'bug:typeof-null': ['kindOf(null)', 'object', 'not an object'],
    'bug:nan-compare': ["parseMarks('abc')", 'NaN', '0'],
    'bug:float-money': ['isPaidInFull([0.1, 0.2], 0.3)', 'false', 'true'],
    'bug:parseint-map': ["toNumbers('10,10,10').join(',')", '10,NaN,2', '10,10,10'],
    'bug:string-concat-amount': ["addFees([{ amount: '500' }, { amount: '250' }])", '0500250', '750'],
    'bug:shallow-copy': ["(() => { const s = { marks: [40], history: [] }; addMark(s, 55); return s.marks.join(',') + '|' + s.history.length; })()", '40,55|1', '40|0'],
    'bug:in-operator': ["hasRoute({ R42: 'Central' }, 'toString')", 'true', 'false'],
    'bug:or-zero': ["runsOf({ name: 'Kiran', runs: 0 })", 'Kiran: did not bat', 'Kiran: 0'],
    'bug:fill-shared-array': ['makeTimetable(3)', '1,1,1', '1,0,0'],
    'bug:foreach-return': ['findBeds([{ number: 101, beds: 2 }, { number: 102, beds: 3 }], 102)', 'null', '3'],
    'bug:switch-fallthrough': ["busFare('suburb')", '35', '20'],
    'bug:slice-last-digits': ["lastFour('1234 5678 9012')", '****012', '****9012'],
    'bug:map-bracket': ["countVotes(['A', 'B', 'A'], 'A')", '0', '2'],
    'bug:recursion-base': ['product([2, 3, 4])', '0', '24'],
    'bug:regex-anchors': ["isValidRoll('ab123456xy')", 'true', 'false'],
    'bug:regex-global-test': ["validCodes(['AB12', 'CD34', 'EF56']).join(',')", 'AB12,EF56', 'AB12,CD34,EF56'],
    'bug:json-map': ["roundTrip(new Map([['A', 2]]))", 'undefined', '2'],
    'bug:array-compare': ["sameRoute(['A', 'B'], ['A', 'B'])", 'false', 'true'],
    'bug:destructure-null-default': ['roomLabel({ room: null })', 'Room: null', 'Room: not assigned'],
    'bug:replace-first-only': ["cleanPhone('98-76-54-32-10')", 'invalid', '9876543210'],
  };

  it('bug hunt functions go wrong with the bug and right with the fix', async () => {
    const got = await pool(BUG_HUNT_ITEMS, async (i) => {
      const [call] = BUG_CALLS[i.key];
      const fixed = i.lines.map((l, n) => (n === i.bugLine ? i.fixedLine : l));
      return {
        key: i.key,
        buggy: await callAfter(i.lines.join('\n'), call),
        fixed: await callAfter(fixed.join('\n'), call),
      };
    });
    expect(Object.keys(BUG_CALLS).sort()).toEqual(BUG_HUNT_ITEMS.map((i) => i.key).sort());
    expect(got).toEqual(
      BUG_HUNT_ITEMS.map((i) => ({ key: i.key, buggy: BUG_CALLS[i.key][1], fixed: BUG_CALLS[i.key][2] }))
    );
  });

  /** What each Parsons function gives for a call. */
  const PARSONS_CALLS: Record<string, [call: string, expected: string]> = {
    'parsons:sum-array': ['sum([1, 2, 3, 4])', '10'],
    'parsons:max-of': ['maxOf([3, 9, 2])', '9'],
    'parsons:reverse-words': ["reverseWords('learn to code')", 'code to learn'],
    'parsons:factorial': ['factorial(5)', '120'],
    'parsons:is-palindrome': ["isPalindrome('Level')", 'true'],
    'parsons:count-words': ["JSON.stringify(countWords('a b a'))", '{"a":2,"b":1}'],
    'parsons:unique': ['JSON.stringify(unique([1, 2, 1, 3, 2]))', '[1,2,3]'],
    'parsons:range': ["range(2, 5).join(',')", '2,3,4'],
    'parsons:safe-load': ['load(async () => ({ items: [1] })).then((r) => JSON.stringify(r))', '[1]'],
    'parsons:title-case': ["titleCase('hello north')", 'Hello North'],
  };

  it('every accepted Parsons order works, and its distractor twin breaks it', async () => {
    const jobs = PARSONS_ITEMS.flatMap((i) =>
      i.accepted.map((order, n) => ({ id: `${i.key}#${n}`, key: i.key, code: order.map((k) => i.lines[k]).join('\n') }))
    );
    const got = await pool(jobs, async (j) => ({
      id: j.id,
      expected: PARSONS_CALLS[j.key][1],
      actual: await callAfter(j.code, PARSONS_CALLS[j.key][0]),
    }));
    expect(Object.keys(PARSONS_CALLS).sort()).toEqual(PARSONS_ITEMS.map((i) => i.key).sort());
    expect(got.filter((g) => g.actual !== g.expected)).toEqual([]);

    const twinned = await pool(PARSONS_ITEMS, async (i) => ({
      key: i.key,
      actual: await callAfter(
        i.lines.map((l, n) => (n === i.twin ? i.distractor : l)).join('\n'),
        PARSONS_CALLS[i.key][0]
      ),
    }));
    expect(twinned.filter((t) => t.actual === PARSONS_CALLS[t.key][1])).toEqual([]);
  });
});
