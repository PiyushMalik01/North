/**
 * Runs every authored snippet on a real Piston runner, so no stored output is written from memory.
 * `npm run test:runner` with `PISTON_URL` set; skipped when it is not.
 */
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '@/lib/grader/languages';
import { PREDICT_ITEMS } from './predict';

if (process.env.CI && !process.env.PISTON_URL) throw new Error('PISTON_URL is not set');

const lang = LANGUAGES.javascript;

interface Run {
  stdout: string;
  stderr: string;
}

/** Runs one program on the runner. */
async function run(source: string): Promise<Run> {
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
  return body.run;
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
});
