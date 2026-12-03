/**
 * Installs the language packages the code runner needs. Idempotent: packages
 * the runner already reports as installed are skipped.
 *
 *   PISTON_URL=http://127.0.0.1:2000 tsx scripts/runner-install.ts
 */
import { LANGUAGES } from '../src/lib/grader/languages';

interface Pkg {
  language: string;
  language_version: string;
  installed: boolean;
}

const base = (process.env.PISTON_URL ?? 'http://127.0.0.1:2000').replace(/\/$/, '');
const headers: Record<string, string> = { 'Content-Type': 'application/json' };
if (process.env.PISTON_TOKEN) headers.Authorization = `Bearer ${process.env.PISTON_TOKEN}`;

async function main() {
  const res = await fetch(`${base}/api/v2/packages`, { headers });
  if (!res.ok) throw new Error(`GET /packages answered ${res.status}`);
  const packages = (await res.json()) as Pkg[];

  const wanted = new Map(Object.values(LANGUAGES).map((l) => [`${l.pkg}@${l.pkgVersion}`, l]));
  // The downloads dominate, so install in parallel.
  await Promise.all(
    [...wanted].map(async ([key, l]) => {
      const have = packages.some(
        (p) => p.language === l.pkg && p.language_version === l.pkgVersion && p.installed
      );
      if (have) {
        process.stdout.write(`${key} already installed\n`);
        return;
      }
      process.stdout.write(`installing ${key}\n`);
      const r = await fetch(`${base}/api/v2/packages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ language: l.pkg, version: l.pkgVersion }),
      });
      if (!r.ok) throw new Error(`installing ${key} answered ${r.status}: ${await r.text()}`);
    })
  );
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
